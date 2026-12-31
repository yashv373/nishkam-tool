// randomize + constraints, checked over 200 draws (values themselves are not compared). +define+BAD: the check is stricter than the constraint.
module tb;
  class pkt;
    rand bit [7:0] len; rand bit [7:0] addr; rand bit [1:0] kind;
    constraint c_len { len inside {[4:16]}; }
    constraint c_addr { addr[1:0] == 2'b00; addr < 128; }
    constraint c_kind { kind != 3; (kind == 0) -> len == 4; }
  endclass
  int bad, ok, seen[3];
  initial begin
    pkt p = new();
    repeat (200) begin
      ok = p.randomize();
      if (!ok || p.len < 4 || p.len > 16 || p.addr[1:0] != 0 || p.addr >= 128 || p.kind == 3 || (p.kind == 0 && p.len != 4)) bad++;
`ifdef BAD
      if (p.len > 10) bad++;
`endif
      if (p.kind < 3) seen[p.kind]++;
    end
    $display("R violations=%0d all_kinds_seen=%0d", bad > 0, seen[0] > 0 && seen[1] > 0 && seen[2] > 0);
    if (bad != 0) $error("constraint violations");
    $finish;
  end
endmodule
