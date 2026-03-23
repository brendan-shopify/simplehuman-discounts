import {
  DiscountClass,
  OrderDiscountSelectionStrategy,
  ProductDiscountSelectionStrategy,
  CartInput,
  CartLinesDiscountsGenerateRunResult,
} from '../generated/api';

export function cartLinesDiscountsGenerateRun(
  input: CartInput,
): CartLinesDiscountsGenerateRunResult {
  if (!input.cart.lines.length) {
    return {operations: []};
  }

  const {cartLinePercentage, orderPercentage, collectionIds} = parseMetafield(
    input.discount.metafield,
  );

  const hasProductDiscountClass = input.discount.discountClasses.includes(
    DiscountClass.Product,
  );
  const hasOrderDiscountClass = input.discount.discountClasses.includes(
    DiscountClass.Order,
  );

  if (!hasProductDiscountClass && !hasOrderDiscountClass) {
    return {operations: []};
  }

  const operations = [];

  if (hasProductDiscountClass && cartLinePercentage > 0) {
    const eligibleLines = input.cart.lines.filter((line) => {
      // Exclude sale items: compareAt exists and is greater than actual price
      const compareAt = line.cost.compareAtAmountPerQuantity?.amount;
      const actual = line.cost.amountPerQuantity.amount;
      if (compareAt != null && Number(compareAt) > Number(actual)) {
        return false;
      }

      // Filter by collection if collectionIds are specified
      if (
        'product' in line.merchandise &&
        collectionIds.length > 0 &&
        !line.merchandise.product.inAnyCollection
      ) {
        return false;
      }

      return true;
    });

    if (eligibleLines.length > 0) {
      operations.push({
        productDiscountsAdd: {
          candidates: [
            {
              message: `${cartLinePercentage}% OFF PRODUCT`,
              targets: eligibleLines.map((line) => ({
                cartLine: {
                  id: line.id,
                },
              })),
              value: {
                percentage: {
                  value: cartLinePercentage,
                },
              },
            },
          ],
          selectionStrategy: ProductDiscountSelectionStrategy.First,
        },
      });
    }
  }

  if (hasOrderDiscountClass && orderPercentage > 0) {
    operations.push({
      orderDiscountsAdd: {
        candidates: [
          {
            message: `${orderPercentage}% OFF ORDER`,
            targets: [
              {
                orderSubtotal: {
                  excludedCartLineIds: [],
                },
              },
            ],
            value: {
              percentage: {
                value: orderPercentage,
              },
            },
          },
        ],
        selectionStrategy: OrderDiscountSelectionStrategy.First,
      },
    });
  }

  return {operations};
}

function parseMetafield(metafield: CartInput['discount']['metafield']): {
  cartLinePercentage: number;
  orderPercentage: number;
  collectionIds: string[];
} {
  try {
    const value = JSON.parse(metafield?.value ?? '{}');
    return {
      cartLinePercentage: value.cartLinePercentage || 0,
      orderPercentage: value.orderPercentage || 0,
      collectionIds: value.collectionIds || [],
    };
  } catch (error) {
    console.error('Error parsing metafield', error);
    return {
      cartLinePercentage: 0,
      orderPercentage: 0,
      collectionIds: [],
    };
  }
}
