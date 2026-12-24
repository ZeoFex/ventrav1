export type BlogPost = {
    slug: string;
    title: string;
    summary: string;
    date: string;
    readMinutes: number;
    /** Paragraphs. A line starting with "## " is a subheading; "- " starts a list item. */
    body: string[];
};

/** Newest first. Written for shop owners: plain words, one idea per paragraph. */
export const POSTS: BlogPost[] = [
    {
        slug: "count-stock-without-closing",
        title: "How to count your stock without closing the shop",
        summary: "A full count every month is hard to keep up. Counting a few shelves each week works better and finds missing stock sooner.",
        date: "24 December 2026",
        readMinutes: 4,
        body: [
            "Most shop owners know their stock figures drift. Items get sold without being rung up, deliveries are short, and some goods spoil. The usual answer is a big count at the end of the month, which means closing early or staying late, and it is easy to skip.",
            "A better way is to count a small part of the shop often.",
            "## Split the shop into sections",
            "Divide your shelves into five or six sections: drinks, provisions, toiletries, and so on. Count one section on a quiet morning each week. In about six weeks, you have counted everything, and the shop never closed.",
            "## Count the expensive and fast items more often",
            "Some items matter more than others. Count the ones that cost a lot or sell quickly every week, for example phone credit, cooking oil, milk or medicines. A missing carton of oil costs you more than a missing packet of matches.",
            "## Write down the difference, not only the number",
            "When the count does not match VentraPOS, record it as a stock take instead of quietly editing the number. VentraPOS keeps the difference, so after a few weeks you can see which items keep going missing. That tells you where to look.",
            "## Ask why before you blame",
            "A gap is not always theft. Check first for a delivery that was not entered, a sale made while the internet was off that has not synced yet, or a return that was not recorded. Fix those and the real gaps stand out.",
            "In VentraPOS, open Inventory, then Stock take. Start a count, search for the items in the section you are counting, enter what you find and save.",
        ],
    },
    {
        slug: "know-your-real-profit",
        title: "Sales are not profit: how to know what your shop really makes",
        summary: "A busy day can still lose money. Record your costs and expenses, and the profit figure starts to mean something.",
        date: "24 December 2026",
        readMinutes: 4,
        body: [
            "A shop can take GHS 3,000 in a day and still make very little. What you keep depends on what the goods cost you and what it cost to run the shop that day.",
            "## Put the cost price on every product",
            "When you add a product, enter what you paid the supplier for one unit as well as the selling price. Without the cost, VentraPOS can only show you sales, not profit. If the price you pay changes, update it when the new delivery comes in.",
            "## Record expenses, even small ones",
            "Rent, light bills, transport to the market, the boy who carries goods, data bundles. Each one is small, but together they decide whether the month was good. Record them under Expenses the day you pay them. Set up the ones that repeat, like rent and salaries, as scheduled expenses so you do not forget.",
            "## Look at profit by product",
            "Some items sell a lot but make almost nothing. Others sell slowly but make a good margin. The product report shows both. Use it to decide what to stock more of, what to raise the price on, and what to stop buying.",
            "## Check once a week",
            "Pick a day, maybe Monday morning, and look at last week's sales, expenses and profit. Ten minutes a week is enough to spot a problem before it becomes a bad month.",
        ],
    },
    {
        slug: "selling-on-credit",
        title: "Selling on credit without losing money",
        summary: "Letting regular customers pay later keeps them loyal, as long as you know exactly who owes what.",
        date: "24 December 2026",
        readMinutes: 3,
        body: [
            "Many shops let trusted customers take goods now and pay at the end of the week or month. It keeps customers coming back. It also goes wrong easily when the record is a notebook that only one person understands.",
            "## Only give credit to named customers",
            "Before a sale on credit, the customer must be saved in VentraPOS with their name and phone number. Then the amount they owe is attached to them, not to a page in a book.",
            "## Set a limit in your head, and stick to it",
            "Decide how much each customer can owe before they must pay something back. Look at the customer's balance before every new credit sale.",
            "## Take part payments",
            "A customer who cannot clear the whole amount can often pay part of it. Record each payment against their account as soon as it comes in, so the balance is always right.",
            "## Follow up early",
            "The customer list shows how much each person owes. Go through it on the same day each week and call the people who owe the most. The longer a debt sits, the harder it is to collect.",
        ],
    },
];

export function findPost(slug: string): BlogPost | undefined {
    return POSTS.find((p) => p.slug === slug);
}
