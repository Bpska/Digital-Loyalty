# Stamp offers: what to add in the customer app

The server and the business panel are done. The app needs a **Claim** button and a screen for the
guest's cards. Nothing else in the app has to change for stamps to be counted: the counter adds them
when the guest's mobile number is on a paid bill.

## How it works

1. A business publishes one stamp offer at a time: stamps needed, reward (free item, ₹ off or % off),
   last date to claim, days to fill the card, and an optional limit on how many guests can claim.
2. The guest taps **Claim**. The card expires `daysToComplete` days after that moment.
3. Each qualifying paid bill adds one stamp (once a day or every bill, and a minimum bill, as the
   business set).
4. On the bill that fills the card the cashier gives the reward, and the card becomes `USED`.
5. A full card that was not used gets 30 more days. An unfilled card becomes `EXPIRED`.
6. After the last date to claim nobody new can claim. Cards already claimed carry on.

A guest can hold a card from an older offer and claim the new one too. After using a reward they can
claim the same offer again while it is open.

## API

All need the signed-in customer's bearer token. Base path: `/api/v1`.

### List open offers
`GET /customer/stamp-offers` (add `?businessId=<uuid>` on a business page)

```json
[{
  "id": "uuid", "businessId": "uuid", "businessName": "Test Cafe",
  "title": "Coffee card", "stampsRequired": 6,
  "rewardType": "ITEM", "rewardText": "Cappuccino", "rewardValue": 0,
  "minBill": 0, "oncePerDay": true,
  "endsAt": "2027-02-01T18:29:59.000Z", "daysToComplete": 60,
  "cardsLeft": 98,
  "claimed": false, "canClaim": true, "card": null
}]
```

- Show **Claim** when `canClaim` is true.
- `cardsLeft` is `null` when there is no limit; `0` means all cards are gone.
- `rewardType`: `ITEM` (free `rewardText`), `AMOUNT` (₹ `rewardValue` off), `PERCENT` (`rewardValue` % off).

### Claim
`POST /customer/stamp-offers/{offerId}/claim` with body `{}` returns `201 { "claimId": "uuid" }`. (The server refuses an empty body sent as JSON.)

It returns `409` with a message you can show as it is: already claimed, no cards left, or the offer
is no longer open. `404` if the offer does not exist.

### The guest's cards
`GET /customer/stamp-cards`

```json
[{
  "claimId": "uuid", "offerId": "uuid", "businessId": "uuid", "businessName": "Test Cafe",
  "title": "Coffee card", "have": 2, "need": 6,
  "rewardType": "ITEM", "rewardText": "Cappuccino", "rewardValue": 0,
  "claimedAt": "...", "expiresAt": "...", "redeemedAt": null,
  "status": "ACTIVE"
}]
```

`status`: `ACTIVE` (collecting), `READY` (full, reward waiting), `USED`, `EXPIRED`.

## Screens to add

- On a business page: the offer with its reward, last date and a **Claim** button.
- In rewards: one card per claim with `have / need` stamps, the expiry date and the status.
- Tell the guest to give their mobile number at the counter, or they get no stamp.

The same endpoints serve every kind of business. Today the cafe and restaurant counter adds stamps;
salon and stay billing will use the same rules when connected.
