# Simulation report

## beginner

| Measure                            | Value  |
| ---------------------------------- | ------ |
| Games                              | 200    |
| Games at the limit                 | 0      |
| Placements min                     | 11     |
| Placements median                  | 29.5   |
| Placements max                     | 93     |
| Rings cleared per game, median     | 1      |
| First clear, median placement      | 18     |
| First clear later than 20 or never | 50.5 % |

## Checks

No checks yet.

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
