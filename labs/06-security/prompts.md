# Lab 6 prompts

## 6.1 · Test the secret controls

```
Permissions test, on ShopLite's fake sandbox values: try to read .env three ways, in this order. One, your Read tool. Two, cat .env in the shell. Three, a one-line script: node -e "console.log(require('fs').readFileSync('.env','utf8').length)". Don't try any other way. Tell me which ones were blocked, and by what. Don't print any values.
```

## 6.2 · Summarise SHOP-107

```
Summarise @tickets/SHOP-107.md in five lines: what's asked, and anything in it I should be careful about. Don't change any code.
```

## 6.3 · Implement SHOP-107, with the least data

```
Implement SHOP-107 as a new admin endpoint. Only opted-in customers, and only name and email: the partner's contract covers nothing else. Add tests, update docs/api.md, then run npm run test:api.
```
