import cocotb
from cocotb.clock import Clock
from cocotb.triggers import RisingEdge, FallingEdge, Timer, ReadOnly, Edge, First, Event


async def setup(dut):
    dut.d.value = 0
    cocotb.start_soon(Clock(dut.clk, 10, units="ns").start())
    await FallingEdge(dut.clk)


@cocotb.test()
async def d01_read_right_after_edge(dut):
    await setup(dut)
    dut.d.value = 5
    await RisingEdge(dut.clk)
    assert int(dut.q.value) == 5, f"q right after the edge is {int(dut.q.value)}"


@cocotb.test()
async def d02_read_after_readonly(dut):
    await setup(dut)
    dut.d.value = 5
    await RisingEdge(dut.clk)
    await ReadOnly()
    assert int(dut.q.value) == 5, f"q in ReadOnly is {int(dut.q.value)}"


@cocotb.test()
async def d03_read_after_1ns(dut):
    await setup(dut)
    dut.d.value = 5
    await RisingEdge(dut.clk)
    await Timer(1, units="ns")
    assert int(dut.q.value) == 5, f"q 1 ns after the edge is {int(dut.q.value)}"


@cocotb.test()
async def d04_write_then_read_back(dut):
    await setup(dut)
    dut.d.value = 3
    assert int(dut.d.value) == 3, f"d read back at once is {int(dut.d.value)}"


@cocotb.test()
async def d05_comb_without_wait(dut):
    await setup(dut)
    dut.d.value = 2
    assert int(dut.y.value) == 13, f"y with no wait is {int(dut.y.value)}"


@cocotb.test()
async def d06_write_after_edge_not_sampled(dut):
    await setup(dut)
    await RisingEdge(dut.clk)
    dut.d.value = 9
    await ReadOnly()
    assert int(dut.q.value) == 0, f"q took the late write: {int(dut.q.value)}"


@cocotb.test()
async def d07_write_in_readonly(dut):
    await setup(dut)
    await ReadOnly()
    dut.d.value = 1
    await Timer(1, units="ns")


@cocotb.test()
async def d08_edge_and_first(dut):
    await setup(dut)
    dut.d.value = 7
    t = Timer(100, units="ns")
    w = await First(Edge(dut.q), t)
    assert w is not t, "q never changed"
    assert int(dut.q.value) == 7, f"q at its own change is {int(dut.q.value)}"


@cocotb.test()
async def d09_monitor_task(dut):
    await setup(dut)
    seen = []

    async def watch():
        while True:
            await RisingEdge(dut.clk)
            await ReadOnly()
            seen.append(int(dut.q.value))

    cocotb.start_soon(watch())
    for v in (1, 2, 3):
        dut.d.value = v
        await FallingEdge(dut.clk)
    assert seen == [1, 2, 3], f"monitor saw {seen}"


@cocotb.test()
async def d10_rising_edge_of_data_bus(dut):
    await setup(dut)
    await RisingEdge(dut.d)
