# Testbench for CV32E40P, after ibex-375/mktb.py (issue #375): the same random stream drives the original SystemVerilog and the sv2v output,
# and a running hash of the core outputs is printed every 20,000 cycles. Run inside the cosim folder: python3 mktb.py  ->  tb.sv
import re
t = open('conv.v').read()
m = t[t.index('module cv32e40p_top ('):]; m = m[:m.index('\nendmodule')]
ins, outs = [], []
for d, w, n in re.findall(r'^\s*(input|output) wire (\[[^\]]*\] )?(\w+);', m, re.M):
    w = int(re.match(r'\[(\d+):0\]', w)[1]) + 1 if w else 1
    (ins if d == 'input' else outs).append((n, w))
assert len(ins) > 10 and len(outs) > 10, (ins, outs)
L = ['module tb;', '  logic clk = 0;']
L += [f'  logic [{w-1}:0] {n};' for n, w in ins if n != 'clk_i'] + [f'  wire [{w-1}:0] {n};' for n, w in outs]
L.append('  cv32e40p_top dut (.clk_i(clk), ' + ', '.join(f'.{n}({n})' for n, _ in ins + outs if n != 'clk_i') + ');')
L.append(r'''
  int unsigned s = 32'h1234567;
  function automatic int unsigned rnd(); s ^= s << 13; s ^= s >> 17; s ^= s << 5; return s; endfunction
  function automatic logic [31:0] instr();
    int unsigned a, b;
    logic [4:0] rd, r1, r2; logic [2:0] f3; logic [11:0] imm;
    a = rnd(); b = rnd(); rd = a[4:0]; r1 = a[9:5]; r2 = a[14:10]; f3 = a[17:15]; imm = b[11:0];
    case (b[31:28])
      0, 1: return {7'b0000001, r2, r1, f3, rd, 7'h33};                                   // mul / div / rem
      2, 3: return {1'b0, b[12] & (f3 == 0 || f3 == 5), 5'b0, r2, r1, f3, rd, 7'h33};
      4, 5: return (f3 == 1 || f3 == 5) ? {1'b0, b[12] & f3[2], 5'b0, r2, r1, f3, rd, 7'h13} : {imm, r1, f3, rd, 7'h13};
      6:    return {imm, r1, (f3 == 3 || f3 > 5) ? 3'd2 : f3, rd, 7'h03};                 // load
      7:    return {imm[11:5], r2, r1, {1'b0, f3[1:0] == 3 ? 2'd2 : f3[1:0]}, imm[4:0], 7'h23};   // store
      8:    return {imm[11], b[17:12], r2, r1, (f3 == 2 || f3 == 3) ? 3'd0 : f3, imm[4:2], 1'b0, imm[0], 7'h63};
      9:    return {b[19:0], rd, b[20] ? 7'h37 : 7'h17};                                  // lui / auipc
      10:   return b[20] ? {1'b0, imm[9:0], 1'b0, 8'b0, rd, 7'h6f} : {imm, r1, 3'b0, rd, 7'h67};
      11:   return {b[20] ? 12'h340 : b[21] ? 12'h304 : 12'h300, r1, (f3[1:0] == 0) ? 3'd1 : f3, rd, 7'h73};   // csr mscratch / mie / mstatus
      default: return {b[15:0], a[31:18], 2'(b[17:16] % 3)};                              // two 16-bit words (compressed; some illegal)
    endcase
  endfunction
  logic ireq = 0, dreq = 0;
  longint unsigned h = 0; int unsigned st = 0, done = 0, mul = 0, dv = 0, exc = 0; int unsigned ni = 0, nd = 0;
  initial begin''')
L += [f"    {n} = '0;" for n, w in ins if n != 'clk_i']
L.append(r'''    fetch_enable_i = 1; boot_addr_i = 32'h80; mtvec_addr_i = 32'h100; dm_halt_addr_i = 32'h200; dm_exception_addr_i = 32'h300;
    instr_gnt_i = 1; data_gnt_i = 1;
    for (int c = 0; c < 200000; c++) begin
      rst_ni = c > 5;
      instr_rvalid_i = ireq; data_rvalid_i = dreq;
      instr_rdata_i = instr(); data_rdata_i = rnd();
      irq_i = (rnd() % 701 == 0) ? (32'(rnd()) & 32'hFFFF0888) : '0;
      #5;
      ireq = rst_ni && instr_req_o; dreq = rst_ni && data_req_o;
      if (rst_ni) begin
        ni += 32'(ireq); nd += 32'(dreq); st += 32'(data_req_o && data_we_o); exc += 32'(dut.core_i.csr_save_cause);
        done += 32'(dut.core_i.mhpmevent_minstret);
        mul += 32'(dut.core_i.ex_valid && dut.core_i.mult_en_ex);
        dv += 32'(dut.core_i.ex_valid && dut.core_i.alu_en_ex && dut.core_i.alu_operator_ex[6:2] == 5'b01100);''')
Q = {'instr_addr_o': 'instr_req_o', 'data_addr_o': 'data_req_o', 'data_we_o': 'data_req_o', 'data_be_o': 'data_req_o',
     'data_wdata_o': 'data_req_o && data_we_o', 'irq_id_o': 'irq_ack_o'}
for n, w in outs:
    L.append(('        if (%s) ' % Q[n] if n in Q else '        ') + f"h = (h ^ 64'({n})) * 64'h100000001b3;")
L.append(r'''      end
      clk = 1; #5; clk = 0;
      if (c % 20000 == 19999) $display("cycle %0d fetches %0d data %0d out_hash %h pc %h wdata %h", c + 1, ni, nd, h, instr_addr_o, data_wdata_o);
    end
    $display("stats retired %0d mul %0d div %0d stores %0d exceptions %0d", done, mul, dv, st, exc);
    $finish;
  end
endmodule''')
open('tb.sv', 'w').write('\n'.join(L) + '\n')
