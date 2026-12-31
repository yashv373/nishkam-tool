// small UVM test: sequence -> sequencer -> driver -> adder DUT -> monitor -> analysis port -> scoreboard.
// +define+BAD: the DUT is off by one when a is 3, so the scoreboard must report it.
`include "uvm_macros.svh"
import uvm_pkg::*;

interface add_if; logic [7:0] a, b; logic [8:0] s; endinterface

class item extends uvm_sequence_item;
  logic [7:0] a, b; logic [8:0] s;
  `uvm_object_utils(item)
  function new(string name = "item"); super.new(name); endfunction
endclass

class seq extends uvm_sequence #(item);
  `uvm_object_utils(seq)
  function new(string name = "seq"); super.new(name); endfunction
  task body();
    for (int i = 0; i < 8; i++) begin
      req = item::type_id::create("req");
      start_item(req); req.a = i; req.b = 10 * i; finish_item(req);
    end
  endtask
endclass

class drv extends uvm_driver #(item);
  `uvm_component_utils(drv)
  virtual add_if vif;
  uvm_analysis_port #(item) ap;
  function new(string name, uvm_component parent); super.new(name, parent); ap = new("ap", this); endfunction
  task run_phase(uvm_phase phase);
    forever begin
      item t;
      seq_item_port.get_next_item(req);
      vif.a = req.a; vif.b = req.b; #10;
      t = item::type_id::create("t"); t.a = vif.a; t.b = vif.b; t.s = vif.s; ap.write(t);
      seq_item_port.item_done();
    end
  endtask
endclass

class sb extends uvm_subscriber #(item);
  `uvm_component_utils(sb)
  int n, wrong;
  function new(string name, uvm_component parent); super.new(name, parent); endfunction
  function void write(item t);
    n++;
    if (t.s !== t.a + t.b) begin wrong++; `uvm_error("SB", $sformatf("a=%0d b=%0d s=%0d", t.a, t.b, t.s)) end
  endfunction
  function void report_phase(uvm_phase phase); `uvm_info("SB", $sformatf("R checked=%0d wrong=%0d", n, wrong), UVM_LOW) endfunction
endclass

class add_test extends uvm_test;
  `uvm_component_utils(add_test)
  drv d; sb s; uvm_sequencer #(item) sqr;
  function new(string name, uvm_component parent); super.new(name, parent); endfunction
  function void build_phase(uvm_phase phase);
    super.build_phase(phase);
    d = drv::type_id::create("d", this); s = sb::type_id::create("s", this); sqr = uvm_sequencer #(item)::type_id::create("sqr", this);
    if (!uvm_config_db #(virtual add_if)::get(this, "", "vif", d.vif)) `uvm_fatal("CFG", "no vif")
  endfunction
  function void connect_phase(uvm_phase phase); d.seq_item_port.connect(sqr.seq_item_export); d.ap.connect(s.analysis_export); endfunction
  task run_phase(uvm_phase phase);
    seq q = seq::type_id::create("q");
    phase.raise_objection(this); q.start(sqr); phase.drop_objection(this);
  endtask
endclass

module tb;
  add_if i();
  adder dut (.a(i.a), .b(i.b), .s(i.s));
  initial begin uvm_config_db #(virtual add_if)::set(null, "*", "vif", i); run_test("add_test"); end
endmodule

// after tb on purpose: Studio simulates the first module of the testbench file as the top
module adder (input [7:0] a, input [7:0] b, output [8:0] s);
`ifdef BAD
  assign s = (a == 3) ? a + b + 1 : a + b;
`else
  assign s = a + b;
`endif
endmodule

