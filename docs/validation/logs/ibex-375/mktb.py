import re
t=open('ibex_small_sv2v.v').read()
m=t[t.index('module ibex_top (\n'):]; m=m[:m.index('\nendmodule')]
W={'(ibex_pkg_IC_NUM_WAYS * prim_ram_1p_pkg_Ram1pReqWidth) - 1':None}
ports=re.findall(r'^\t(input|output) wire (\[[^\]]*\] )?(\w+);',m,re.M)
ins,outs=[],[]
for d,w,n in ports:
    if 'cfg_icache' in n: continue   # RAM config, unused without an ICache
    w=int(re.match(r'\[(\d+):0\]',w)[1])+1 if w else 1
    (ins if d=='input' else outs).append((n,w))
L=['module tb;','  logic clk = 0;']
L+=[f'  logic [{w-1}:0] {n};' for n,w in ins if n!='clk_i']+[f'  wire [{w-1}:0] {n};' for n,w in outs]
L.append('  ibex_top dut (.clk_i(clk), '+', '.join(f'.{n}({n})' for n,_ in ins+outs if n!='clk_i')+');')
# memories: grant at once, answer one cycle later with data from the shared xorshift stream
L.append(r'''
  int unsigned s = 32'h1234567;
  function automatic int unsigned rnd(); s ^= s << 13; s ^= s >> 17; s ^= s << 5; return s; endfunction
  // a legal RV32IMC instruction of a random kind
  function automatic logic [31:0] instr();
    int unsigned a = rnd(), b = rnd();
    logic [4:0] rd = a[4:0], r1 = a[9:5], r2 = a[14:10]; logic [2:0] f3 = a[17:15]; logic [11:0] imm = b[11:0];
    case (b[31:28])
      0, 1: return {7'b0000001, r2, r1, f3, rd, 7'h33};                                   // mul / div / rem
      2, 3: return {1'b0, b[12] & (f3 == 0 || f3 == 5), 5'b0, r2, r1, f3, rd, 7'h33};     // reg-reg ALU
      4, 5: return (f3 == 1 || f3 == 5) ? {1'b0, b[12] & f3[2], 5'b0, r2, r1, f3, rd, 7'h13} : {imm, r1, f3, rd, 7'h13};
      6:    return {imm, r1, (f3 == 3 || f3 > 5) ? 3'd2 : f3, rd, 7'h03};                 // load
      7:    return {imm[11:5], r2, r1, {1'b0, f3[1:0] == 3 ? 2'd2 : f3[1:0]}, imm[4:0], 7'h23};   // store
      8:    return {imm[11], b[17:12], r2, r1, (f3 == 2 || f3 == 3) ? 3'd0 : f3, imm[4:2], 1'b0, imm[0], 7'h63};
      9:    return {b[19:0], rd, b[20] ? 7'h37 : 7'h17};                                  // lui / auipc
      10:   return b[20] ? {1'b0, imm[9:0], 1'b0, 8'b0, rd, 7'h6f} : {imm, r1, 3'b0, rd, 7'h67};   // jal / jalr
      11:   return {b[20] ? 12'h340 : 12'hb00, r1, (f3[1:0] == 0) ? 3'd1 : f3, rd, 7'h73};         // csr mscratch / mcycle
      default: return {b[15:0], a[31:18], 2'(b[17:16] % 3)};                              // two 16-bit words (compressed; some illegal)
    endcase
  endfunction
  logic ireq = 0, dreq = 0;
  longint unsigned h = 0; int unsigned st = 0, done = 0, mul = 0, dv = 0, exc = 0; int unsigned ni = 0, nd = 0;
  initial begin''')
for n,w in ins:
    if n!='clk_i': L.append(f"    {n} = '0;")
L.append(r'''    fetch_enable_i = 4'b0101; cheriot_enable_i = 4'b1010; cheriot_enable_shadow_i = 4'b1010; cheriot_enable_cmp_i = 4'b1010;
    scan_rst_ni = 1; boot_addr_i = 32'h80; instr_gnt_i = 1; data_gnt_i = 1;
    for (int c = 0; c < 200000; c++) begin
      rst_ni = c > 5;
      instr_rvalid_i = ireq; data_rvalid_i = dreq;
      instr_rdata_i = instr(); data_rdata_i = rnd();
      instr_err_i = ireq && (rnd() % 997 == 0); data_err_i = dreq && (rnd() % 499 == 0);
      irq_timer_i = rnd() % 1501 == 0; irq_fast_i = (rnd() % 2003 == 0) ? 15'(rnd()) : '0;
      #5;
      ireq = rst_ni && instr_req_o; dreq = rst_ni && data_req_o;
      if (rst_ni) begin
        ni += ireq; nd += dreq; st += data_req_o && data_we_o; exc += dut.u_ibex_core.csr_save_cause;
        done += dut.u_ibex_core.instr_id_done; mul += dut.u_ibex_core.instr_id_done && dut.u_ibex_core.mult_en_ex;
        dv += dut.u_ibex_core.instr_id_done && dut.u_ibex_core.div_en_ex;''')
for n,w in outs:
    parts=[f'{n}[{min(i+63,w-1)}:{i}]' for i in range(0,w,64)] if w>1 else [n]
    # valid-qualified buses only
    q={'instr_addr_o':'instr_req_o','data_addr_o':'data_req_o','data_we_o':'data_req_o','data_be_o':'data_req_o','data_wdata_o':'data_req_o && data_we_o'}.get(n)
    for p in parts:
        L.append(('        if (%s) ' % q if q else '        ')+f"h = (h ^ 64'({p})) * 64'h100000001b3;")
L.append(r'''      end
      clk = 1; #5; clk = 0;
      if (c % 20000 == 19999) $display("cycle %0d fetches %0d data %0d out_hash %h pc %h wdata %h", c + 1, ni, nd, h, instr_addr_o, data_wdata_o);
    end
    $display("stats retired %0d mul %0d div %0d stores %0d exceptions %0d", done, mul, dv, st, exc);
    $finish;
  end
endmodule''')
open('tb.sv','w').write('\n'.join(L)+'\n')
