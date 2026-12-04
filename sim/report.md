# Simulation report

## beginner

| Measure                            | Value  |
| ---------------------------------- | ------ |
| Games                              | 200    |
| Games at the limit                 | 0      |
| Score, median                      | 6163.5 |
| Placements median                  | 121    |
| Moves with an empty stock          | 0.0 %  |
| Moves with a full stock            | 0.0 %  |
| Rings cleared per game, median     | 18     |
| Placements min                     | 44     |
| Placements max                     | 184    |
| First clear, median placement      | 14     |
| First clear later than 20 or never | 12.5 % |

## skilled (dial 0)

| Measure                        | Value   |
| ------------------------------ | ------- |
| Games                          | 200     |
| Games at the limit             | 0       |
| Score, median                  | 15622.5 |
| Placements median              | 230     |
| Moves with an empty stock      | 0.0 %   |
| Moves with a full stock        | 0.0 %   |
| Rings cleared per game, median | 38      |
| Placements min                 | 106     |
| Placements q1                  | 203     |
| Placements q3                  | 250.25  |
| Placements max                 | 337     |

## skilled (dial 0.25)

| Measure                        | Value   |
| ------------------------------ | ------- |
| Games                          | 200     |
| Games at the limit             | 0       |
| Score, median                  | 17196.5 |
| Placements median              | 223.5   |
| Moves with an empty stock      | 0.0 %   |
| Moves with a full stock        | 11.3 %  |
| Rings cleared per game, median | 35      |
| Placements min                 | 120     |
| Placements q1                  | 196.75  |
| Placements q3                  | 246     |
| Placements max                 | 322     |

## skilled (dial 0.5)

| Measure                        | Value   |
| ------------------------------ | ------- |
| Games                          | 200     |
| Games at the limit             | 0       |
| Score, median                  | 17855.5 |
| Placements median              | 224     |
| Moves with an empty stock      | 0.1 %   |
| Moves with a full stock        | 6.3 %   |
| Rings cleared per game, median | 34      |
| Placements min                 | 120     |
| Placements q1                  | 200     |
| Placements q3                  | 245     |
| Placements max                 | 327     |

## skilled (dial 0.75)

| Measure                        | Value  |
| ------------------------------ | ------ |
| Games                          | 200    |
| Games at the limit             | 0      |
| Score, median                  | 16448  |
| Placements median              | 214.5  |
| Moves with an empty stock      | 16.9 % |
| Moves with a full stock        | 4.9 %  |
| Rings cleared per game, median | 32     |
| Placements min                 | 67     |
| Placements q1                  | 186.75 |
| Placements q3                  | 239.25 |
| Placements max                 | 308    |

## skilled (dial 1)

| Measure                        | Value  |
| ------------------------------ | ------ |
| Games                          | 200    |
| Games at the limit             | 0      |
| Score, median                  | 12904  |
| Placements median              | 186    |
| Moves with an empty stock      | 73.4 % |
| Moves with a full stock        | 2.3 %  |
| Rings cleared per game, median | 27     |
| Placements min                 | 81     |
| Placements q1                  | 149    |
| Placements q3                  | 207.25 |
| Placements max                 | 325    |

## Checks

| Check  | Result | Measured                                                        | Limit                                   |
| ------ | ------ | --------------------------------------------------------------- | --------------------------------------- |
| SIM-02 | pass   | median placements 224 (skilled, dial 0.5)                       | 150 to 300                              |
| SIM-03 | pass   | median level 8 (beginner)                                       | at least 7                              |
| SIM-04 | pass   | median first clear 14, 12.5 % later than 20 or never (beginner) | median at most 15, 5.0 % to 25.0 % late |
| SIM-05 | pass   | best median score 17855.5 at dial 0.5                           | best at dial 0.25, 0.5, 0.75            |
| SIM-06 | pass   | skilled (dial 0.5) wins 200 of 200 seeds (100.0 %)              | at least 90.0 %                         |

## Tuning

| Name                | Value                |
| ------------------- | -------------------- |
| lives               | 3                    |
| discardsStart       | 3                    |
| discardsMax         | 5                    |
| mistapPenaltiesMs   | [500,1000,2000,4000] |
| graceMs             | 100                  |
| placementPoints     | 10                   |
| clearPoints         | 100                  |
| singleColourFactor  | 3                    |
| comboMax            | 6                    |
| positionCopies      | 2                    |
| positionFreeWeight  | 0.5                  |
| forgivingPlacements | 30                   |
| colourCopies        | 2                    |
| bonusFromPlacement  | 20                   |
| jokerChance         | 0.03                 |
| cleanerChance       | 0.02                 |
| swipeMinPx          | 30                   |
| swipeMinSpeed       | 0.3                  |
| tapTolerancePx      | 10                   |

### levels

| Level | From placement | Timer ms | Colours | Multiplier |
| ----- | -------------- | -------- | ------- | ---------- |
| 1     | 0              | 4500     | 2       | 1          |
| 2     | 8              | 4300     | 2       | 1.25       |
| 3     | 18             | 4100     | 3       | 1.5        |
| 4     | 40             | 4000     | 3       | 1.75       |
| 5     | 55             | 3900     | 4       | 2          |
| 6     | 75             | 3600     | 4       | 2.25       |
| 7     | 95             | 3300     | 5       | 2.5        |
| 8     | 120            | 3000     | 5       | 2.75       |
| 9     | 145            | 2700     | 6       | 3          |
| 10    | 175            | 2400     | 6       | 3.25       |
| 11    | 205            | 2200     | 6       | 3.5        |
| 12    | 240            | 2000     | 6       | 3.75       |
