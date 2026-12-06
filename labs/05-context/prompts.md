# Lab 5 prompts

## 5.1 · Read everything (the expensive way)

```
Read every file in web/src, then tell me why the cart is slow when I type in the search box.
```

## 5.2 · Point at the file (the cheap way)

```
@web/src/store/cartSlice.ts SHOP-106: the cart panel re-renders on every keystroke in the search box. Why? Point to the lines, in three sentences. Don't change any code.
```

## 5.3 · Fix SHOP-106

```
Fix SHOP-106: the cart panel should re-render only when the cart changes, not on every keystroke. Keep the search highlight in the cart working. Add a test to web/src/store/cartSlice.test.ts, then run npm run test:web.
```

## Compact with a focus

```
/compact Keep only the SHOP-106 fix: which files changed, why, and the test result.
```
