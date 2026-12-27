# Commerce, launch and showcase sites

Legal notes are prompts, not advice: check the user's market with counsel. Sources checked 2026-12-27.

Contents: product launch · e-commerce · luxury · restaurant and food · travel · portfolios · creative agencies.
States in general: `references/foundations/states.md`.

## Product launch site
- **Job:** one visit, often from a link on a phone: "what is it, is it for me, can I have it, what does it cost".
- **First:** the object or UI itself, doing its thing; one sentence naming the category and the difference; price or "from" price and availability (ship date, waitlist, region).
- **Order:** show, then prove the one claim, then specs and compatibility, then buy. A spec sheet must exist as real text, not only inside scroll scenes.
- **Interaction:** let the visitor operate the claim (drag the hinge, hear the noise cancelling with a labelled toggle, type into the tool). Scroll pinning only when order carries meaning, always skippable.
- **Refuse:** dark hero, giant gradient word, three feature cards, logo strip, "Reimagined."
- **Only here:** true-scale view against a familiar object; the teardown or cross-section as navigation; a before/after on the visitor's own input.
- **Costs trust:** renders of features that are not shipping without saying so; price hidden until a form; autoplaying sound; a 30 MB sequence before anything readable.
- **States that decide:** pre-order, waitlist joined (position or what happens next), sold out, unavailable in region, video/3D failed (poster image carries the message), slow network.
- **Experts expect:** charge date for pre-orders (now or at shipment), estimated ship window as a range, battery and performance claims with test conditions footnoted.

## E-commerce
- **Job:** find, judge, buy; repeat buyers want reorder and tracking more than discovery. Sessions are interrupted and resumed.
- **First (product page):** image, name, price with what it includes, variant choice, stock, delivery date for this postcode, buy button. Returns policy one line near the button.
- **Interaction:** variant change updates image, price, stock and URL; unavailable combinations stay visible and marked, not hidden; add to cart confirms in place without leaving the page; guest checkout; address autocomplete with manual entry.
- **Refuse:** identical card grid with "Quick view", fake countdowns, a newsletter modal on arrival.
- **Only here:** comparison of the two things the shopper is actually weighing; size guidance from garment measurements against one they own; imagery that answers fit and scale.
- **Costs money:** total changing at the last step; cart lost on sign-in or back; coupon field so prominent buyers leave to hunt codes; payment error that clears the form; double charge from a second tap (idempotency key, disabled-with-label button).
- **States that decide:** out of stock between cart and pay, price changed since added, payment pending or bank redirect abandoned (never "failed" until known), partial shipment, return and refund status.
- **Journey:** search or land → filter → product → cart → address → delivery → pay → confirmation → tracking → return.
- **Experts expect:** currency with locale formatting (`Intl.NumberFormat`); tax-inclusive prices where required (MRP in India, https://consumeraffairs.gov.in/public/upload/admin/cmsfiles/whatsnews/FAQs_on_Packaged_Commodities,_Rules_2011_whatsnews.pdf ; total price in the EU, https://europa.eu/youreurope/citizens/consumers/shopping/pricing-payments/index_en.htm); delivery as dates, not "3–5 days"; EU discounts show the lowest price of at least the prior 30 days, with national exceptions (https://europa.eu/youreurope/citizens/consumers/unfair-treatment/unfair-pricing/index_en.htm); renewal price and cancel method shown before a subscription; EU accessibility rules cover online shops from 28 June 2025; service firms under 10 staff and €2m turnover are exempt (https://europa.eu/youreurope/business/selling-in-eu/selling-goods-services/accessibility/index_en.htm).

## Luxury commerce
- **Job:** rare, high-value, researched over weeks; the visit is often to verify and desire, the purchase may happen with a person.
- **First:** the piece, large and accurately lit; name and reference; price or an honest "price on request"; how to see it or speak to someone.
- **Interaction:** slow is a choice for imagery, never for controls. Zoom to material level (stitch, grain, movement). Appointment and enquiry remember context so nobody repeats the reference.
- **Refuse:** black background, thin uppercase serif, gold accent, parallax. That is a costume, not luxury.
- **Only here:** macro photography as navigation; provenance and making as a verifiable record; finish shown under changing light from real photography.
- **Costs trust:** colour-inaccurate images, upsell popups, stock-counter urgency, low-resolution zoom, unstated import duties.
- **States that decide:** by appointment, waiting list, allocated, reserved until a date, personalised (non-returnable, said before paying).
- **Experts expect:** reference numbers, materials with grade (18k, not "gold"), dimensions in mm, duties and insurance on delivery, certificate and service terms.

## Restaurant and food
- **Job:** decide tonight, in seconds, on a phone, often standing outside: open now, what is the food, price level, where, book or order.
- **First:** open/closed with today's hours, address with map link, phone, menu, book/order button.
- **Menu:** real HTML text with prices, never a PDF or photo of a menu. Sticky section jumps; dietary filters that keep the section structure.
- **Refuse:** full-screen food video with the hours in the footer; script font for dish names.
- **Only here:** the menu that changes by time of day; tonight's table availability as the hero; a kitchen-true order status (accepted, cooking, out) with honest times.
- **Costs trust:** stale hours on holidays, sold-out items orderable, fees appearing at payment, allergen data guessed.
- **States that decide:** closed now (when it opens), kitchen closing soon, fully booked (next slots), item sold out, outside delivery area, order rejected after payment (refund timing).
- **Experts expect:** allergens per dish (14 in the EU, required for loose food, https://food.ec.europa.eu/food-safety/labelling-and-nutrition/food-information-consumers-legislation/mandatory-food-information_en ; UK online orders need them before purchase and at delivery, https://www.gov.uk/government/publications/food-allergen-labelling-and-information-requirements-technical-guidance/food-allergen-labelling-and-information-requirements-technical-guidance ; the US list of 9 is a packaged-food label rule, https://www.fda.gov/food/food-allergies/faster-act-sesame-ninth-major-food-allergen); veg/non-veg logo and allergens on menus of larger or centrally licensed Indian food businesses (https://fssai.gov.in/upload/uploadfiles/files/Comp_Labelling%20Display_Version%20VII_03042025.pdf); tax and service charge stated; booking in the venue's time zone.

## Travel
- **Job:** infrequent booking with a lot of comparison, then frequent anxious checking during the trip.
- **First:** while shopping, total price, times with duration and stops, and cancellation terms. During a trip, the next event: time, gate or address, reference code, offline.
- **Interaction:** keep search criteria editable in place; flexible-date price grid; filters show the result count before applying; never reorder results under the finger while prices load.
- **Refuse:** beach hero with a floating search pill and "Discover your next adventure".
- **Only here:** a timeline with time-zone changes drawn; the map and list as one linked selection; a fare difference stated as what you lose or gain.
- **Costs money:** times without zone, "+1 day" arrivals unmarked, name not matching passport, pre-ticked extras, price change at payment without explicit re-consent.
- **States that decide:** price expired, held but not ticketed, schedule change, cancelled with rebooking options, offline itinerary.
- **Experts expect:** local times labelled, 24h per locale, baggage allowance per fare, all-inclusive price per traveller and total (required for US and EU airfares: https://www.law.cornell.edu/cfr/text/14/399.84 and the EU pricing page above), hotel fees payable at property.

## Portfolios
- **Job:** a recruiter or client scans for 30–90 seconds, then returns to show someone else.
- **First:** who, what kind of work, strongest piece visible without interaction, how to contact.
- **Interaction:** every project has its own URL; index is scannable (year, role, client, type); one signature idea that comes from the person's craft.
- **Refuse:** "Hi, I'm X, I craft digital experiences", skill percentage bars, custom cursor hiding the real one, preloader.
- **Only here:** process as evidence (rejected drafts, constraints, measured result); the site itself as a specimen of the craft.
- **Costs trust:** unclear role in team work, confidential material, dead links, hover-only captions on touch.
- **States that decide:** project under NDA, media still loading, no JavaScript (text and links work), print or PDF version.
- **Experts expect:** your role, collaborators, year, image credits and licences.

## Creative agencies
- **Job:** a buyer shortlisting: "have they solved our kind of problem, who would we work with, what does it take".
- **First:** recognisable work with the client's problem in one line; a route to filter by sector or discipline; contact.
- **Interaction:** showmanship is allowed and must never block: navigation reachable at all times, motion has a reduced variant, case study reads as a document.
- **Refuse:** giant marquee "WE MAKE BRANDS MOVE", hover-reveal list with no images on touch, scroll-jacked services.
- **Only here:** the showreel as an index (timestamps open the case study); an outcome ledger; an enquiry that scopes budget and timing in plain questions.
- **Costs trust:** logos of clients not actually served, results without baseline or period, forms with no reply expectation.
- **States that decide:** enquiry sent (who replies, by when), video blocked from autoplay, heavy media on cellular.
- **Experts expect:** captions on reel, credits, baseline and date range on any metric.
