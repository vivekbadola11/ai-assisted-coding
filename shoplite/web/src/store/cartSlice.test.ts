import { describe, expect, it } from 'vitest';
import type { CartDto } from '../api/client';
import reducer, {
  addToCart,
  loadCart,
  selectCartView,
  selectLineMatchesSearch,
  setSearchQuery,
  type CartState,
} from './cartSlice';
import type { RootState } from './index';

const cart: CartDto = {
  id: 7,
  customerId: null,
  couponCode: null,
  status: 'open',
  items: [{ productId: 1, name: 'Cotton Crew T-Shirt', unitPrice: 499, quantity: 2 }],
  totals: { subtotal: 998, discount: 0, tax: 179.64, shipping: 49, total: 1226.64 },
};

describe('cartSlice', () => {
  it('starts empty', () => {
    const state = reducer(undefined, { type: 'unknown' });
    expect(state.cartId).toBeNull();
    expect(state.items).toEqual([]);
  });

  it('stores the search query', () => {
    const state = reducer(undefined, setSearchQuery('mug'));
    expect(state.searchQuery).toBe('mug');
  });

  it('receives the cart returned by the API', () => {
    const state = reducer(undefined, loadCart.fulfilled(cart, 'request-1'));
    expect(state.cartId).toBe(7);
    expect(state.items).toHaveLength(1);
    expect(state.totals?.subtotal).toBe(998);
    expect(state.status).toBe('idle');
  });

  it('records API errors', () => {
    const state = reducer(
      undefined,
      addToCart.rejected(new Error('Product is out of stock'), 'request-2', { productId: 9 }),
    );
    expect(state.status).toBe('failed');
    expect(state.error).toBe('Product is out of stock');
  });
});

describe('cart selectors (SHOP-106)', () => {
  const asRoot = (cartState: CartState) => ({ cart: cartState }) as RootState;
  const loaded = reducer(undefined, loadCart.fulfilled(cart, 'request-1'));

  it('returns the same cart view while the shopper types in the search box', () => {
    const before = selectCartView(asRoot(loaded));
    const typedM = reducer(loaded, setSearchQuery('m'));
    const typedMu = reducer(typedM, setSearchQuery('mu'));

    // Same reference, so useSelector sees no change and <Cart> doesn't re-render.
    expect(selectCartView(asRoot(typedM))).toBe(before);
    expect(selectCartView(asRoot(typedMu))).toBe(before);
  });

  it('returns a new cart view when the cart itself changes', () => {
    const before = selectCartView(asRoot(loaded));
    const updated: CartDto = { ...cart, items: [{ ...cart.items[0], quantity: 3 }] };
    const after = selectCartView(asRoot(reducer(loaded, addToCart.fulfilled(updated, 'request-3', { productId: 1 }))));

    expect(after).not.toBe(before);
    expect(after.itemCount).toBe(3);
    expect(after.lines[0].lineTotal).toBe(1497);
  });

  it('highlights cart lines that match the search, ignoring case', () => {
    const name = 'Cotton Crew T-Shirt';
    expect(selectLineMatchesSearch(asRoot(loaded), name)).toBe(false);
    expect(selectLineMatchesSearch(asRoot(reducer(loaded, setSearchQuery('CREW'))), name)).toBe(true);
    expect(selectLineMatchesSearch(asRoot(reducer(loaded, setSearchQuery('mug'))), name)).toBe(false);
  });
});
