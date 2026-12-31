import cocotb
from cocotb.clock import Clock
from cocotb.triggers import FallingEdge, Timer


async def setup(dut):
    dut.load.value = 0
    dut.d.value = 1
    cocotb.start_soon(Clock(dut.clk, 10, units="ns").start())
    await FallingEdge(dut.clk)


@cocotb.test()
async def x01_int_of_x(dut):
    await setup(dut)
    assert int(dut.r.value) == 0


@cocotb.test()
async def x02_x_is_not_zero(dut):
    await setup(dut)
    assert dut.r.value != 0, "x compared equal to 0"


@cocotb.test()
async def x03_x_in_message(dut):
    await setup(dut)
    assert dut.r.value == 0, f"r is {dut.r.value}"


@cocotb.test()
async def x04_str_of_x(dut):
    await setup(dut)
    s = str(dut.r.value)
    assert s.lower() == "xxxx", f"str(r) is {s!r}"


@cocotb.test()
async def x05_partly_x(dut):
    await setup(dut)
    s = str(dut.part.value)
    assert s.lower() == "xx01", f"str(part) is {s!r}"


@cocotb.test()
async def x06_after_load(dut):
    await setup(dut)
    dut.load.value = 1
    dut.d.value = 12
    await FallingEdge(dut.clk)
    assert dut.r.value == 12, f"r is {dut.r.value}"


@cocotb.test()
async def x07_value_in_message(dut):
    await setup(dut)
    dut.load.value = 1
    dut.d.value = 10
    await FallingEdge(dut.clk)
    assert dut.r.value == 11, f"r is {dut.r.value}"
