// classes: virtual methods, queue, associative array, mailbox. +define+BAD: one expected value is wrong.
module tb;
  class shape; virtual function int area(); return 0; endfunction endclass
  class sq extends shape; int s; function new(int s); this.s = s; endfunction
    virtual function int area(); return s * s; endfunction endclass
  int q[$], m[string], sum, got; mailbox #(int) mb = new();
  initial begin
    shape h; sq a = new(7); h = a;
    q = {3, 1, 2}; q.push_back(9); q.sort(); foreach (q[i]) sum += q[i];
    m["a"] = 1; m["b"] = 2;
    fork mb.put(42); mb.get(got); join
    $display("R area=%0d sum=%0d first=%0d size=%0d keys=%0d got=%0d", h.area(), sum, q[0], q.size(), m.num(), got);
`ifdef BAD
    if (h.area() != 50) $error("area mismatch");
`else
    if (h.area() != 49 || sum != 15 || got != 42) $error("mismatch");
`endif
    $finish;
  end
endmodule
