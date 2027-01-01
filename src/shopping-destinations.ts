export type ShoppingDestination = {
  id: string;
  name: string;
  category: string;
  description: string;
  url: string;
  availability: string;
};

export const shoppingDestinationCategories = [
  'International Shopping',
  'Fashion',
  'Finance Market',
  'Gift Cards',
  'Event Tickets',
  'Travel',
  'Groceries',
  'Courier & Loyalty',
] as const;

export const shoppingDestinations: ShoppingDestination[] = [
  { id:'amazon', name:'Amazon', category:'International Shopping', description:'Global marketplace for electronics, home, books and everyday products.', url:'https://www.amazon.com/', availability:'Country, seller and shipping availability vary.' },
  { id:'ebay', name:'eBay', category:'International Shopping', description:'Shop new, pre-owned and collectible products from global sellers.', url:'https://www.ebay.com/', availability:'Seller shipping and import availability vary.' },
  { id:'walmart', name:'Walmart', category:'International Shopping', description:'Shop electronics, home essentials, apparel and everyday products.', url:'https://www.walmart.com/', availability:'Store, delivery and international shipping availability vary.' },
  { id:'shein', name:'SHEIN', category:'Fashion', description:'Fashion, accessories, beauty and lifestyle shopping.', url:'https://us.shein.com/', availability:'Regional storefront, delivery and duties may vary.' },
  { id:'etsy', name:'Etsy', category:'Fashion', description:'Discover handmade, personalized, vintage and independent-seller products.', url:'https://www.etsy.com/', availability:'Seller shipping and customs charges vary.' },
  { id:'jamaica-stock-exchange', name:'Jamaica Stock Exchange', category:'Finance Market', description:'Official market information, listed securities and investor resources.', url:'https://www.jamstockex.com/', availability:'Investment access is subject to licensed broker and account eligibility.' },
  { id:'financial-services-commission', name:'Financial Services Commission Jamaica', category:'Finance Market', description:'Regulatory information and resources for securities, insurance and pensions.', url:'https://www.fscjamaica.org/', availability:'Information directory only; not a TIKORA investment recommendation.' },
  { id:'bank-of-jamaica', name:'Bank of Jamaica', category:'Finance Market', description:'Central-bank information, financial stability and payment-system resources.', url:'https://boj.org.jm/', availability:'Official public information.' },
  { id:'amazon-gift-cards', name:'Amazon Gift Cards', category:'Gift Cards', description:'Browse Amazon gift card options and redemption information.', url:'https://www.amazon.com/gift-cards/', availability:'Country, denomination and redemption restrictions apply.' },
  { id:'giftcards-com', name:'Giftcards.com', category:'Gift Cards', description:'Browse digital and physical gift card options.', url:'https://www.giftcards.com/', availability:'Issuer country and recipient restrictions apply.' },
  { id:'eneba', name:'Eneba', category:'Gift Cards', description:'Explore digital gift cards, game cards and downloadable products.', url:'https://www.eneba.com/', availability:'Region, currency and activation restrictions apply.' },
  { id:'eventbrite', name:'Eventbrite', category:'Event Tickets', description:'Discover events, experiences and tickets.', url:'https://www.eventbrite.com/', availability:'Event location, organizer and ticket availability vary.' },
  { id:'ticketmaster', name:'Ticketmaster', category:'Event Tickets', description:'Browse concerts, sports, theatre and live entertainment tickets.', url:'https://www.ticketmaster.com/', availability:'Event and regional ticket availability vary.' },
  { id:'booking-com', name:'Booking.com', category:'Travel', description:'Search hotels, stays, flights and travel experiences.', url:'https://www.booking.com/', availability:'Prices, taxes and availability depend on destination and dates.' },
  { id:'expedia', name:'Expedia', category:'Travel', description:'Compare flights, hotels, vacation packages and car rentals.', url:'https://www.expedia.com/', availability:'Provider, destination and date restrictions apply.' },
  { id:'skyscanner', name:'Skyscanner', category:'Travel', description:'Compare flight, hotel and car-hire options from travel providers.', url:'https://www.skyscanner.com/', availability:'Final prices and booking terms are set by the selected provider.' },
  { id:'airbnb', name:'Airbnb', category:'Travel', description:'Discover vacation rentals, stays and experiences.', url:'https://www.airbnb.com/', availability:'Host, location and local rules apply.' },
  { id:'walmart-grocery', name:'Walmart Grocery', category:'Groceries', description:'Browse grocery and household essentials.', url:'https://www.walmart.com/cp/grocery/ groceries', availability:'Delivery and pickup are limited to supported service areas.' },
  { id:'instacart', name:'Instacart', category:'Groceries', description:'Explore grocery delivery and pickup from participating retailers.', url:'https://www.instacart.com/', availability:'Retailer and delivery coverage varies by address.' },
  { id:'dhl', name:'DHL', category:'Courier & Loyalty', description:'International shipping, courier services and shipment tracking.', url:'https://www.dhl.com/', availability:'Service, delivery times and customs fees vary by route.' },
  { id:'fedex', name:'FedEx', category:'Courier & Loyalty', description:'International courier, freight and package tracking services.', url:'https://www.fedex.com/', availability:'Service and customs fees vary by destination.' },
  { id:'aeropost', name:'Aeropost', category:'Courier & Loyalty', description:'Cross-border shopping and package forwarding services for the Caribbean.', url:'https://aeropost.com/', availability:'Country, membership and shipping terms apply.' },
  { id:'myus', name:'MyUS', category:'Courier & Loyalty', description:'Package forwarding and international shipping services.', url:'https://www.myus.com/', availability:'Membership, carrier and customs terms apply.' },
];
