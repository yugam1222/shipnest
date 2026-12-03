# ShipNest presentation website

**You sell. We fulfil.**

## Open the website on a Mac

Double-click **launch-shipnest.command** in Finder and leave its Terminal window open while presenting. The browser opens at [http://127.0.0.1:4173](http://127.0.0.1:4173).

You can also open Terminal in this folder and run `npm start`. ShipNest uses Node.js 22.13 or newer, including Node's built-in SQLite database. It takes no package installation, credentials or internet connection to launch.

## Presentation walkthrough

1. Start on **Home**. Use **How It Works** to explain the asset-light workflow and **Pricing** to show the difference between the proposed subscription, fulfilment fee and courier charges.
2. Choose **Explore demo → Open seller workspace**. Review orders, low stock and inbound discrepancies for the fictional seller Sunday Supply.
3. Switch to **Operations workspace → Order queue** and open **SN-1043**. Confirm stock, start picking, confirm packing, enter a sample courier and AWB, schedule pickup and record courier handover.
4. Switch back to the seller. Open that same order in **Shipments** to see the AWB and timestamped status history. Open **Billing & invoices** to review separate charge lines and generate a sample invoice PDF.
5. To demonstrate onboarding, create a demo seller account and submit the business profile. Switch to Operations to review the seller in **Seller approval**. **Paper Field** is a second fictional seller for demonstrating account isolation.

Use sample names and addresses. Workspaces and fees are clearly labelled as presentation data and provisional prices. An enquiry is saved locally. OTP, real payments, verified WhatsApp contact details, live tracking, channel integrations and warehouse partner accounts require a later release and verified providers.

## Navigation and roles

| Area | Screens |
| --- | --- |
| Public | Home, How It Works, Pricing, About, Contact, FAQ, Login, Signup, Terms and Privacy |
| Seller | Overview, Orders, Products / SKUs, Inventory, Inbound Shipments, Shipments, Returns, Billing, Subscription, Analytics, Support and Settings |
| Operations | Overview, Seller Approval, Inbound Receiving, Inventory, Order Queue, Pick / Pack / Dispatch, Courier Tracking, Returns / Exceptions, Plans / Billing, Partners, Reports, Support and Audit |

## Data and workflow

The local SQLite database is created in the project folder on first run. Separate tables hold seller accounts, users, sessions, products, inbound notices, orders, returns, charges, invoices, tickets, stock movements, audit events and partner candidates. Seller-owned records carry a seller ID foreign key. The server reads seller records through the authenticated session's seller ID and checks operations permissions before changing fulfilment states. Stock reservations and multi-record updates run in database transactions.

Public endpoints expose provisional plans, demo signup, login and local contact enquiries. An authenticated workspace endpoint serves role-scoped reads. Validated workflow actions handle writes and append audit records. Invoice downloads require the matching seller session or a billing-authorised staff session. The demo uses a local passphrase or fictional sample account and runs on loopback on the presentation laptop.

| Workflow | State progression |
| --- | --- |
| Onboarding | Draft → Pending review → Approved / active, Action required, Rejected or Suspended |
| Inbound | Expected → Received, or Discrepancy → Seller acknowledgement → Reconciled |
| Order | New → Confirmed / stock reserved → Picking → Packed → Label generated → Ready for pickup → Shipped / courier accepted → Out for delivery → Delivered |
| Return | Requested → In transit / Received at hub → Inspection pending → Awaiting seller decision → Decision submitted → Closed |

The presentation MVP supports manual and CSV order intake, manual tracking, returns, itemised charges and PDF invoices. Hosted deployment would require production authentication, payment and messaging providers, tenant and role reviews, operating partner configuration, and published commercial policies.
# shipnest
