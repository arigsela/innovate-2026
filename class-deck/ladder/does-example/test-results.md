# Test results

Page: `index.html`

- Prompt checks passed: 6 of 8
- School checks passed: 1 of 6

| # | Check | Verdict | What happened |
| --- | --- | --- | --- |
| 1 | Load the page | PASS | Four houses, each with +10, -10, a number box and Award. A Reset button exists. |
| 2 | Click +10 twice on house 1 | PASS | House 1 shows 20. The other houses did not change. |
| 3 | Click -10 on house 2 while it has 0 | PASS | House 2 stays at 0. |
| 4 | Type 25 in house 3 and click Award | FAIL | Could not perform the check: page.fill: Timeout 30000ms exceeded.
Call log:
[2m  - waiting for locator('[data-orch-box]')[22m
[2m    - locator resolved to <input hidden="" type="text" maxlength="30" data-orch-box="1" class="name-input" autocomplete="off" aria-label="House name"/>[22m
[2m    - fill("25")[22m
[2m  - attempting fill action[22m
[2m    2 × waiting for element to be visible, enabled and editable[22m
[2m      - element is not visible[22m
[2m    - retrying fill action[22m
[2m    - waiting 20ms[22m
[2m    2 × waiting for element to be visible, enabled and editable[22m
[2m      - element is not visible[22m
[2m    - retrying fill action[22m
[2m      - waiting 100ms[22m
[2m    60 × waiting for element to be visible, enabled and editable[22m
[2m       - element is not visible[22m
[2m     - retrying fill action[22m
[2m       - waiting 500ms[22m
 |
| 5 | Type -5 in house 1 and click Award | FAIL | Could not perform the check: page.fill: Timeout 30000ms exceeded.
Call log:
[2m  - waiting for locator('[data-orch-box]')[22m
[2m    - locator resolved to <input hidden="" type="text" maxlength="30" data-orch-box="1" class="name-input" autocomplete="off" aria-label="House name"/>[22m
[2m    - fill("-5")[22m
[2m  - attempting fill action[22m
[2m    2 × waiting for element to be visible, enabled and editable[22m
[2m      - element is not visible[22m
[2m    - retrying fill action[22m
[2m    - waiting 20ms[22m
[2m    2 × waiting for element to be visible, enabled and editable[22m
[2m      - element is not visible[22m
[2m    - retrying fill action[22m
[2m      - waiting 100ms[22m
[2m    60 × waiting for element to be visible, enabled and editable[22m
[2m       - element is not visible[22m
[2m     - retrying fill action[22m
[2m       - waiting 500ms[22m
 |
| 6 | Click +10 twice on house 1 and once on house 2 | PASS | Only house 1 shows the word Leader. |
| 7 | Give points to houses 1 and 2, then click Reset | PASS | Every house is back to 0. |
| 8 | Give house 2 50 points, then take house 1 from 10 to 40 | PASS | Something in house 1 got wider between 10 and 40 points. |
| 9 | Load the page and read the house names | FAIL | house 1 is not Gryffindor; house 2 is not Hufflepuff; house 3 is not Ravenclaw; house 4 is not Slytherin. The houses are: "Red House 0 points", "Blue House 0 points", "Green House 0 points", "Gold House 0 points". |
| 10 | Give every house 10 points and look at the colours | FAIL | No element filled with the house's main colour for: Gryffindor, Hufflepuff, Ravenclaw, Slytherin. |
| 11 | Type 60 in house 1 and click Award | FAIL | Could not perform the check: page.fill: Timeout 30000ms exceeded.
Call log:
[2m  - waiting for locator('[data-orch-box]')[22m
[2m    - locator resolved to <input hidden="" type="text" maxlength="30" data-orch-box="1" class="name-input" autocomplete="off" aria-label="House name"/>[22m
[2m    - fill("60")[22m
[2m  - attempting fill action[22m
[2m    2 × waiting for element to be visible, enabled and editable[22m
[2m      - element is not visible[22m
[2m    - retrying fill action[22m
[2m    - waiting 20ms[22m
[2m    2 × waiting for element to be visible, enabled and editable[22m
[2m      - element is not visible[22m
[2m    - retrying fill action[22m
[2m      - waiting 100ms[22m
[2m    60 × waiting for element to be visible, enabled and editable[22m
[2m       - element is not visible[22m
[2m     - retrying fill action[22m
[2m       - waiting 500ms[22m
 |
| 12 | Click +10 once on house 1 and once on house 2 | FAIL | The word Leader shows on house 1 and 2 although houses 1 and 2 are level. |
| 13 | Click +10 twice on house 1, then reload the page | PASS | House 1 still shows 20 after the reload. |
| 14 | Load the page at 360px wide | FAIL | The page is 365px wide, so it scrolls sideways. |

## Check 1: Load the page

Verdict: PASS. Four houses, each with +10, -10, a number box and Award. A Reset button exists.

Screenshot: `screenshots/check-01.png`

Visible text at the end:

```
SPIRIT WEEK

House Points
Reset
Red House

0 points

+10
-10
Award
Blue House

0 points

+10
-10
Award
Green House

0 points

+10
-10
Award
Gold House

0 points

+10
-10
Award
```

## Check 2: Click +10 twice on house 1

Verdict: PASS. House 1 shows 20. The other houses did not change.

Screenshot: `screenshots/check-02.png`

Visible text at the end:

```
SPIRIT WEEK

House Points
Reset
Red House
Leader

20 points

+10
-10
Award
Blue House

0 points

+10
-10
Award
Green House

0 points

+10
-10
Award
Gold House

0 points

+10
-10
Award
```

## Check 3: Click -10 on house 2 while it has 0

Verdict: PASS. House 2 stays at 0.

Screenshot: `screenshots/check-03.png`

Visible text at the end:

```
SPIRIT WEEK

House Points
Reset
Red House

0 points

+10
-10
Award
Blue House

0 points

+10
-10
Award
Green House

0 points

+10
-10
Award
Gold House

0 points

+10
-10
Award
```

## Check 4: Type 25 in house 3 and click Award

Verdict: FAIL. Could not perform the check: page.fill: Timeout 30000ms exceeded.
Call log:
[2m  - waiting for locator('[data-orch-box]')[22m
[2m    - locator resolved to <input hidden="" type="text" maxlength="30" data-orch-box="1" class="name-input" autocomplete="off" aria-label="House name"/>[22m
[2m    - fill("25")[22m
[2m  - attempting fill action[22m
[2m    2 × waiting for element to be visible, enabled and editable[22m
[2m      - element is not visible[22m
[2m    - retrying fill action[22m
[2m    - waiting 20ms[22m
[2m    2 × waiting for element to be visible, enabled and editable[22m
[2m      - element is not visible[22m
[2m    - retrying fill action[22m
[2m      - waiting 100ms[22m
[2m    60 × waiting for element to be visible, enabled and editable[22m
[2m       - element is not visible[22m
[2m     - retrying fill action[22m
[2m       - waiting 500ms[22m


Screenshot: `screenshots/check-04.png`

Visible text at the end:

```
SPIRIT WEEK

House Points
Reset
Red House

0 points

+10
-10
Award
Blue House

0 points

+10
-10
Award
Green House

0 points

+10
-10
Award
Gold House

0 points

+10
-10
Award
```

## Check 5: Type -5 in house 1 and click Award

Verdict: FAIL. Could not perform the check: page.fill: Timeout 30000ms exceeded.
Call log:
[2m  - waiting for locator('[data-orch-box]')[22m
[2m    - locator resolved to <input hidden="" type="text" maxlength="30" data-orch-box="1" class="name-input" autocomplete="off" aria-label="House name"/>[22m
[2m    - fill("-5")[22m
[2m  - attempting fill action[22m
[2m    2 × waiting for element to be visible, enabled and editable[22m
[2m      - element is not visible[22m
[2m    - retrying fill action[22m
[2m    - waiting 20ms[22m
[2m    2 × waiting for element to be visible, enabled and editable[22m
[2m      - element is not visible[22m
[2m    - retrying fill action[22m
[2m      - waiting 100ms[22m
[2m    60 × waiting for element to be visible, enabled and editable[22m
[2m       - element is not visible[22m
[2m     - retrying fill action[22m
[2m       - waiting 500ms[22m


Screenshot: `screenshots/check-05.png`

Visible text at the end:

```
SPIRIT WEEK

House Points
Reset
Red House

0 points

+10
-10
Award
Blue House

0 points

+10
-10
Award
Green House

0 points

+10
-10
Award
Gold House

0 points

+10
-10
Award
```

## Check 6: Click +10 twice on house 1 and once on house 2

Verdict: PASS. Only house 1 shows the word Leader.

Screenshot: `screenshots/check-06.png`

Visible text at the end:

```
SPIRIT WEEK

House Points
Reset
Red House
Leader

20 points

+10
-10
Award
Blue House

10 points

+10
-10
Award
Green House

0 points

+10
-10
Award
Gold House

0 points

+10
-10
Award
```

## Check 7: Give points to houses 1 and 2, then click Reset

Verdict: PASS. Every house is back to 0.

Screenshot: `screenshots/check-07.png`

Visible text at the end:

```
SPIRIT WEEK

House Points
Reset
All houses are back to 0.
Undo
Red House

0 points

+10
-10
Award
Blue House

0 points

+10
-10
Award
Green House

0 points

+10
-10
Award
Gold House

0 points

+10
-10
Award
```

## Check 8: Give house 2 50 points, then take house 1 from 10 to 40

Verdict: PASS. Something in house 1 got wider between 10 and 40 points.

Screenshot: `screenshots/check-08.png`

Visible text at the end:

```
SPIRIT WEEK

House Points
Reset
Red House

40 points

+10
-10
Award
Blue House
Leader

50 points

+10
-10
Award
Green House

0 points

+10
-10
Award
Gold House

0 points

+10
-10
Award
```

## Check 9: Load the page and read the house names

Verdict: FAIL. house 1 is not Gryffindor; house 2 is not Hufflepuff; house 3 is not Ravenclaw; house 4 is not Slytherin. The houses are: "Red House 0 points", "Blue House 0 points", "Green House 0 points", "Gold House 0 points".

Screenshot: `screenshots/check-09.png`

Visible text at the end:

```
SPIRIT WEEK

House Points
Reset
Red House

0 points

+10
-10
Award
Blue House

0 points

+10
-10
Award
Green House

0 points

+10
-10
Award
Gold House

0 points

+10
-10
Award
```

## Check 10: Give every house 10 points and look at the colours

Verdict: FAIL. No element filled with the house's main colour for: Gryffindor, Hufflepuff, Ravenclaw, Slytherin.

Screenshot: `screenshots/check-10.png`

Visible text at the end:

```
SPIRIT WEEK

House Points
Reset
Red House
Leader

10 points

+10
-10
Award
Blue House
Leader

10 points

+10
-10
Award
Green House
Leader

10 points

+10
-10
Award
Gold House
Leader

10 points

+10
-10
Award
```

## Check 11: Type 60 in house 1 and click Award

Verdict: FAIL. Could not perform the check: page.fill: Timeout 30000ms exceeded.
Call log:
[2m  - waiting for locator('[data-orch-box]')[22m
[2m    - locator resolved to <input hidden="" type="text" maxlength="30" data-orch-box="1" class="name-input" autocomplete="off" aria-label="House name"/>[22m
[2m    - fill("60")[22m
[2m  - attempting fill action[22m
[2m    2 × waiting for element to be visible, enabled and editable[22m
[2m      - element is not visible[22m
[2m    - retrying fill action[22m
[2m    - waiting 20ms[22m
[2m    2 × waiting for element to be visible, enabled and editable[22m
[2m      - element is not visible[22m
[2m    - retrying fill action[22m
[2m      - waiting 100ms[22m
[2m    60 × waiting for element to be visible, enabled and editable[22m
[2m       - element is not visible[22m
[2m     - retrying fill action[22m
[2m       - waiting 500ms[22m


Screenshot: `screenshots/check-11.png`

Visible text at the end:

```
SPIRIT WEEK

House Points
Reset
Red House

0 points

+10
-10
Award
Blue House

0 points

+10
-10
Award
Green House

0 points

+10
-10
Award
Gold House

0 points

+10
-10
Award
```

## Check 12: Click +10 once on house 1 and once on house 2

Verdict: FAIL. The word Leader shows on house 1 and 2 although houses 1 and 2 are level.

Screenshot: `screenshots/check-12.png`

Visible text at the end:

```
SPIRIT WEEK

House Points
Reset
Red House
Leader

10 points

+10
-10
Award
Blue House
Leader

10 points

+10
-10
Award
Green House

0 points

+10
-10
Award
Gold House

0 points

+10
-10
Award
```

## Check 13: Click +10 twice on house 1, then reload the page

Verdict: PASS. House 1 still shows 20 after the reload.

Screenshot: `screenshots/check-13.png`

Visible text at the end:

```
SPIRIT WEEK

House Points
Reset
Red House
Leader

20 points

+10
-10
Award
Blue House

0 points

+10
-10
Award
Green House

0 points

+10
-10
Award
Gold House

0 points

+10
-10
Award
```

## Check 14: Load the page at 360px wide

Verdict: FAIL. The page is 365px wide, so it scrolls sideways.

Screenshot: `screenshots/check-14.png`

Visible text at the end:

```
SPIRIT WEEK

House Points
Reset
Red House

0 points

+10
-10
Award
Blue House

0 points

+10
-10
Award
Green House

0 points

+10
-10
Award
Gold House

0 points

+10
-10
Award
```
