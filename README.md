# WANTS
Created and architected by Adam Ronald Leatham, with assistance from Claude AI.

**Don't search for what you want. Tell the marketplace what you want.**

## What it is
WANTS is a buyer-powered marketplace, New Zealand first. Buyers post what they are looking for, and sellers come to them with offers. One account can both buy and sell. It is live at www.wants.nz

## How it works
1. Register and accept the terms.
2. Post a Want with a category, details, budget and town.
3. Sellers browse or search Wants and send offers.
4. The buyer accepts or declines. Sellers can withdraw a pending offer.
5. Buyer and seller message each other, with photos if needed.
6. Payment and delivery are arranged directly between them, off the site.

## Features
- Categories and search
- My Wants and offers sent
- Profiles with photos
- Messages: send, delete your own, archive
- Buddies
- Report and block
- Safety warnings at first contact
- Admin area for the creator and appointed admins

## How long Wants stay listed
A Want stays listed for 30 days. It is then deleted with its offers, unless Auto-reset is on or an offer has been accepted. Sold Wants leave the Browse list and are kept as a record.

## Files
- index.html: main app
- legal.js: terms, privacy, safety
- account.js: account features
- photos.js: photo features
- expiry.js: 30-day expiry and Auto-reset
- admin-delete.js: admin account deletion
- logo.jpg: logo

## Backend
Supabase (database, sign-in, photo storage), with the site hosted on GitHub Pages. An hourly job, wants-expiry, deletes or resets expired Wants.
