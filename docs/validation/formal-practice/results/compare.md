| Problem | Answer | Design | Ours (browser) | SymbiYosys | Verdict |
|---|---|---|---|---|---|
| formal-assert-max | reference | good | PROVED | PROVED (PASS) | match |
| formal-assert-max | reference | m1 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assert-max | reference | m2 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assert-max | reference | m3 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assert-max | only-y-a | good | PROVED | PROVED (PASS) | match |
| formal-assert-max | only-y-a | m1 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assert-max | only-y-a | m2 | MISSED | MISSED (PASS) | match |
| formal-assert-max | only-y-a | m3 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assert-max | empty | good | RULE | PROVED (PASS) | n/a (rule before tools) |
| formal-assert-max | empty | m1 | RULE | MISSED (PASS) | n/a (rule before tools) |
| formal-assert-max | empty | m2 | RULE | MISSED (PASS) | n/a (rule before tools) |
| formal-assert-max | empty | m3 | RULE | MISSED (PASS) | n/a (rule before tools) |
| formal-assert-max | too-strong | good | FAIL | FAIL (FAIL) | match |
| formal-assert-max | too-strong | m1 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assert-max | too-strong | m2 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assert-max | too-strong | m3 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assume-dec | reference | good | PROVED | PROVED (PASS) | match |
| formal-assume-dec | reference | m1 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assume-dec | reference | m2 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assume-dec | reference | m3 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assume-dec | no-assume | good | FAIL | FAIL (FAIL) | match |
| formal-assume-dec | no-assume | m1 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assume-dec | no-assume | m2 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assume-dec | no-assume | m3 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assume-dec | assert-holds-without-assume | good | PROVED | PROVED (PASS) | match |
| formal-assume-dec | assert-holds-without-assume | m1 | MISSED | MISSED (PASS) | match |
| formal-assume-dec | assert-holds-without-assume | m2 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assume-dec | assert-holds-without-assume | m3 | MISSED | MISSED (PASS) | match |
| formal-assume-dec | assume-too-much | good | PROVED | PROVED (PASS) | match |
| formal-assume-dec | assume-too-much | m1 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assume-dec | assume-too-much | m2 | CAUGHT | CAUGHT (FAIL) | match |
| formal-assume-dec | assume-too-much | m3 | MISSED | MISSED (PASS) | match |
| formal-assume-dec | assume-on-y | good | PROVED | PROVED (PASS) | match |
| formal-assume-dec | assume-on-y | m1 | MISSED | MISSED (PASS) | match |
| formal-assume-dec | assume-on-y | m2 | MISSED | ERROR (ERROR) | differs: assume(y < x) with y = x is never true, so every run is vacuous. SymbiYosys stops with ERROR (no inputs left); ours reports the run as a pass. The grader still rejects it: the answer misses the other bugs. |
| formal-assume-dec | assume-on-y | m3 | MISSED | MISSED (PASS) | match |
| formal-counter-max | reference | good | PROVED | PROVED (PASS) | match |
| formal-counter-max | reference | m1 | CAUGHT | CAUGHT (FAIL) | match |
| formal-counter-max | reference | m2 | CAUGHT | CAUGHT (FAIL) | match |
| formal-counter-max | 9 | good | FAIL | FAIL (FAIL) | match |
| formal-counter-max | 9 | m1 | CAUGHT | CAUGHT (FAIL) | match |
| formal-counter-max | 9 | m2 | CAUGHT | CAUGHT (FAIL) | match |
| formal-counter-max | 12 | good | PROVED | BOUNDED (UNKNOWN) | differs: yosys sat -tempinduct starts the induction step from the design initial values (initial q = 0), so its PROVED is not a real k-induction proof; SymbiYosys does not prove it (induction step fails from q = 12). The property holds on reachable states, and the seeded bug m1 still rejects this answer. |
| formal-counter-max | 12 | m1 | MISSED | MISSED (UNKNOWN) | match |
| formal-counter-max | 12 | m2 | CAUGHT | CAUGHT (FAIL) | match |
| formal-cover-full | reference | good | REACHED | REACHED (PASS) | match |
| formal-cover-full | reference | m1 | UNREACHED | UNREACHED (FAIL) | match |
| formal-cover-full | reference | m2 | UNREACHED | UNREACHED (FAIL) | match |
| formal-cover-full | covers-empty | good | REACHED | REACHED (PASS) | match |
| formal-cover-full | covers-empty | m1 | REACHED | REACHED (PASS) | match |
| formal-cover-full | covers-empty | m2 | REACHED | REACHED (PASS) | match |
| formal-cover-full | unreachable | good | UNREACHED | UNREACHED (FAIL) | match |
| formal-cover-full | unreachable | m1 | UNREACHED | UNREACHED (FAIL) | match |
| formal-cover-full | unreachable | m2 | UNREACHED | UNREACHED (FAIL) | match |
| formal-cover-full | two-covers | good | RULE | REACHED (PASS) | n/a (rule before tools) |
| formal-cover-full | two-covers | m1 | RULE | UNREACHED (FAIL) | n/a (rule before tools) |
| formal-cover-full | two-covers | m2 | RULE | UNREACHED (FAIL) | n/a (rule before tools) |
| formal-induction | reference | good | PROVED | PROVED (PASS) | match |
| formal-induction | reference | m1 | CAUGHT | CAUGHT (FAIL) | match |
| formal-induction | reference | m2 | CAUGHT | CAUGHT (FAIL) | match |
| formal-induction | only-q-255 | good | BOUNDED | BOUNDED (UNKNOWN) | match |
| formal-induction | only-q-255 | m1 | MISSED | MISSED (UNKNOWN) | match |
| formal-induction | only-q-255 | m2 | MISSED | MISSED (UNKNOWN) | match |
| formal-induction | q-199 | good | BOUNDED | BOUNDED (UNKNOWN) | match |
| formal-induction | q-199 | m1 | MISSED | MISSED (UNKNOWN) | match |
| formal-induction | q-199 | m2 | MISSED | MISSED (UNKNOWN) | match |
| formal-onehot-fsm | reference | good | PROVED | PROVED (PASS) | match |
| formal-onehot-fsm | reference | m1 | CAUGHT | CAUGHT (FAIL) | match |
| formal-onehot-fsm | reference | m2 | CAUGHT | CAUGHT (FAIL) | match |
| formal-onehot-fsm | at-most-one | good | PROVED | PROVED (PASS) | match |
| formal-onehot-fsm | at-most-one | m1 | CAUGHT | CAUGHT (FAIL) | match |
| formal-onehot-fsm | at-most-one | m2 | MISSED | MISSED (PASS) | match |
| formal-onehot-fsm | not-zero-only | good | PROVED | PROVED (PASS) | match |
| formal-onehot-fsm | not-zero-only | m1 | MISSED | MISSED (PASS) | match |
| formal-onehot-fsm | not-zero-only | m2 | CAUGHT | CAUGHT (FAIL) | match |

match 66, differs 2, n/a 7, total 75
