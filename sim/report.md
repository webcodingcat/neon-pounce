# Simulation report

## beginner

| Measure                            | Value  |
| ---------------------------------- | ------ |
| Games                              | 200    |
| Games at the limit                 | 0      |
| Score, median                      | 1837.5 |
| Placements median                  | 53     |
| Moves with an empty stock          | 0.0 %  |
| Moves with a full stock            | 0.4 %  |
| Rings cleared per game, median     | 7      |
| Placements min                     | 12     |
| Placements max                     | 115    |
| First clear, median placement      | 14     |
| First clear later than 20 or never | 12.0 % |

## skilled (dial 0)

| Measure                        | Value  |
| ------------------------------ | ------ |
| Games                          | 200    |
| Games at the limit             | 0      |
| Score, median                  | 15619  |
| Placements median              | 230    |
| Moves with an empty stock      | 0.0 %  |
| Moves with a full stock        | 0.0 %  |
| Rings cleared per game, median | 38     |
| Placements min                 | 106    |
| Placements q1                  | 203    |
| Placements q3                  | 250.25 |
| Placements max                 | 337    |

## skilled (dial 0.25)

| Measure                        | Value   |
| ------------------------------ | ------- |
| Games                          | 200     |
| Games at the limit             | 0       |
| Score, median                  | 17604.5 |
| Placements median              | 223.5   |
| Moves with an empty stock      | 0.0 %   |
| Moves with a full stock        | 13.3 %  |
| Rings cleared per game, median | 35      |
| Placements min                 | 122     |
| Placements q1                  | 203     |
| Placements q3                  | 249     |
| Placements max                 | 329     |

## skilled (dial 0.5)

| Measure                        | Value  |
| ------------------------------ | ------ |
| Games                          | 200    |
| Games at the limit             | 0      |
| Score, median                  | 17719  |
| Placements median              | 218    |
| Moves with an empty stock      | 0.1 %  |
| Moves with a full stock        | 7.6 %  |
| Rings cleared per game, median | 33     |
| Placements min                 | 133    |
| Placements q1                  | 195.75 |
| Placements q3                  | 239.5  |
| Placements max                 | 316    |

## skilled (dial 0.75)

| Measure                        | Value  |
| ------------------------------ | ------ |
| Games                          | 200    |
| Games at the limit             | 0      |
| Score, median                  | 16361  |
| Placements median              | 212.5  |
| Moves with an empty stock      | 18.4 % |
| Moves with a full stock        | 6.3 %  |
| Rings cleared per game, median | 31.5   |
| Placements min                 | 116    |
| Placements q1                  | 188    |
| Placements q3                  | 235.5  |
| Placements max                 | 326    |

## skilled (dial 1)

| Measure                        | Value  |
| ------------------------------ | ------ |
| Games                          | 200    |
| Games at the limit             | 0      |
| Score, median                  | 12673  |
| Placements median              | 179    |
| Moves with an empty stock      | 71.7 % |
| Moves with a full stock        | 3.5 %  |
| Rings cleared per game, median | 26     |
| Placements min                 | 53     |
| Placements q1                  | 149.75 |
| Placements q3                  | 208    |
| Placements max                 | 307    |

## Checks

| Check  | Result | Measured                                                        | Limit                                   |
| ------ | ------ | --------------------------------------------------------------- | --------------------------------------- |
| SIM-02 | pass   | median placements 218 (skilled, dial 0.5)                       | 150 to 300                              |
| SIM-03 | pass   | median level 4 (beginner)                                       | at least 4                              |
| SIM-04 | pass   | median first clear 14, 12.0 % later than 20 or never (beginner) | median at most 15, 5.0 % to 25.0 % late |
| SIM-05 | pass   | best median score 17719 at dial 0.5                             | best at dial 0.25, 0.5, 0.75            |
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
| 1     | 0              | 5500     | 2       | 1          |
| 2     | 12             | 5000     | 2       | 1.25       |
| 3     | 25             | 4600     | 3       | 1.5        |
| 4     | 40             | 4200     | 3       | 1.75       |
| 5     | 55             | 3900     | 4       | 2          |
| 6     | 75             | 3600     | 4       | 2.25       |
| 7     | 95             | 3300     | 5       | 2.5        |
| 8     | 120            | 3000     | 5       | 2.75       |
| 9     | 145            | 2700     | 6       | 3          |
| 10    | 175            | 2400     | 6       | 3.25       |
| 11    | 205            | 2200     | 6       | 3.5        |
| 12    | 240            | 2000     | 6       | 3.75       |
