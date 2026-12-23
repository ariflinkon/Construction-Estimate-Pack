# How the figures are made

All of this is in `resources/js/lib/estimate.ts` and `templates.ts`. **A civil engineer has not reviewed it yet. That should happen before it is sold.**

## Quantities

| Work | Quantity | Unit |
|---|---|---|
| Earth, filling, concrete | n × length × width × height | cft |
| Rod from the drawing | n × length (ft) × D² / 532, D in mm | kg |
| Rod, rough | concrete (cft) × percent × 222.3 | kg |
| Shuttering, plaster, paint | n × length × height | sft |
| 10-inch brickwork | n × length × height × 10/12 | cft |
| 5-inch brickwork | n × length × height | sft |
| Tiles | n × length × width | sft |

A line can be deducted, for doors and windows.

## Materials in one unit, before waste

- **Concrete**: 1.5 parts loose material for 1 part cast. A bag of cement is 1.25 cft. 100 cft of 1:2:4 takes 17.1 bags, 42.9 cft sand and 85.7 cft khoa.
- **Brickwork**: brick 9½ × 4½ × 2¾ inches, laid as 10 × 5 × 3. That is 11.52 bricks per cft, or 4.8 per sft of a 5-inch wall. What is left is mortar.
- **Mortar and plaster**: 1.33 parts loose for 1 part finished.
- **Tiles**: a 1-inch bed of 1:4 mortar. **Sand filling**: 1.25 parts loose.

Waste to begin with: cement 3%, rod 5%, bricks 5%, sand 10%, khoa and stone 5%, tiles 7%, paint 5%. Each can be changed in an estimate.

## Money

1. Cost of one unit = materials with waste + labour, or the customer's own figure.
2. Rate = cost × (1 + overhead % + profit %), rounded to paisa. Amount = quantity × rate, rounded, so Excel gives the same.
3. Contingency on the sum, then VAT on both. VAT starts at 0, because the rate depends on the customer.

## The new house template

Columns about every 14 feet; beams 10 × 12 inches; slab 5 inches; columns 10 × 12, 15 or 18 inches by number of floors; footings 4 + 0.6 × floors feet wide, 5 feet deep; rod at 1% (footings), 3% (columns) and 1.6% (slab and beams) of the concrete. Inner walls, doors, windows and bathrooms follow from the floor area. No piles, basement or lift.

It gives about ৳2,200 to 2,800 per sft with standard finish, in the lower part of what 2026 cost guides for Dhaka say. A test keeps it within 1,800 to 3,800.

## Prices

`resources/data/rates.json` has the starting prices. Cement, rod, brick and sand are Dhaka retail prices printed in Jugantor on 6 December 2026, stone is from Estimatrix, 27 October 2026. **Labour, khoa, filling sand, tiles and paint have no source. They are guesses, marked as such in the app, and need real figures** in the app under "বাজার দর প্রকাশ" (administrators only). Doors, windows, electrical and bathroom costs in the template are guesses too.
