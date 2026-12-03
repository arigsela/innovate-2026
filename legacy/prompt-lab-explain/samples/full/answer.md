## How the total is built

1. **Limit** (`shop.js:25`): each quantity is cut to a maximum of 6. The comment on line 9 says 10. The comment is wrong.
2. **Cookies** (`shop.js:29`): every third cookie is free.
3. **Pizza** (`shop.js:30`): from 4 slices, each slice costs $2.50 and not $3.00.
4. **Codes** (`shop.js:12`):
   - `SPIRIT10` takes 10% off the subtotal.
   - `HOUSECUP` takes $2.00 off, but only when the subtotal is $10.00 or more.
5. **Tax** (`shop.js:44`): the tax rate is 7%. Water is not taxed.
6. **Delivery** (`shop.js:45`): delivery costs $1.50. It is free when the order is $20.00 or more after the discount.
7. **Rounding** (`shop.js:46`): the total is rounded to the nearest 5 cents.

## Do not trust

- `staffDiscount` on line 18 is never called. The code STAFF does nothing.

## Check me

- Order 2 pizza slices: subtotal $6.00, tax $0.42, delivery $1.50, total $7.90.
- Order 3 cookies with the code SPIRIT10: discount $0.30.

```mermaid
flowchart LR
  items --> subtotal --> discount --> tax --> delivery --> round --> total
```
