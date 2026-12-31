import cocotb
from cocotb.clock import Clock
from cocotb.triggers import RisingEdge, FallingEdge, ClockCycles, Timer, ReadOnly, with_timeout
from cocotb.utils import get_sim_time


async def reset(dut):
    cocotb.start_soon(Clock(dut.clk, 10, units="ns").start())
    dut.rst.value = 1
    dut.en.value = 1
    await FallingEdge(dut.clk)
    await FallingEdge(dut.clk)
    dut.rst.value = 0


@cocotb.test()
async def c01_counts_up(dut):
    await reset(dut)
    for _ in range(3):
        await FallingEdge(dut.clk)
    assert int(dut.q.value) == 3
    dut._log.info("q is %d", int(dut.q.value))


@cocotb.test()
async def c02_wrong_value(dut):
    await reset(dut)
    await FallingEdge(dut.clk)
    assert int(dut.q.value) == 9, f"counter should be 9, got {int(dut.q.value)}"


@cocotb.test(timeout_time=60, timeout_unit="ns")
async def c03_test_timeout(dut):
    await reset(dut)
    await ClockCycles(dut.clk, 100)


@cocotb.test()
async def c04_with_timeout(dut):
    await reset(dut)
    await with_timeout(ClockCycles(dut.clk, 100), 40, "ns")


@cocotb.test()
async def c05_python_exception(dut):
    await reset(dut)
    table = {}
    table["missing"] += 1


@cocotb.test()
async def c06_edge_that_never_comes(dut):
    dut.rst.value = 0
    await RisingEdge(dut.rst)
    assert False, "not reached"


@cocotb.test(expect_fail=True)
async def c07_expected_failure(dut):
    await reset(dut)
    assert False, "on purpose"


@cocotb.test(skip=True)
async def c08_skipped(dut):
    assert False


@cocotb.test()
async def c09_no_such_signal(dut):
    dut.enable.value = 1


@cocotb.test()
async def c10_sim_time(dut):
    await reset(dut)
    await RisingEdge(dut.clk)
    t = get_sim_time(units="ns")
    assert t == 20, f"rising edge at {t} ns"


@cocotb.test()
async def c11_first_rising_edge(dut):
    cocotb.start_soon(Clock(dut.clk, 10, units="ns").start())
    await RisingEdge(dut.clk)
    t = get_sim_time(units="ns")
    assert t == 0, f"first rising edge at {t} ns"


@cocotb.test()
async def c12_unit_keyword(dut):
    cocotb.start_soon(Clock(dut.clk, 10, unit="ns").start())
    await Timer(12, unit="ns")
    assert get_sim_time(unit="ns") == 12


@cocotb.test(expect_error=KeyError)
async def c13_expected_error(dut):
    {}["missing"]


@cocotb.test()
async def c14_reset_forgotten(dut):
    cocotb.start_soon(Clock(dut.clk, 10, units="ns").start())
    dut.rst.value = 0
    for _ in range(3):
        await FallingEdge(dut.clk)
    assert int(dut.q.value) >= 0
