const STORAGE_KEY = "smartorder_platform_state_v1";

function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function isoDaysAgo(days, hourOffset = 10) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hourOffset, 15, 0, 0);
  return d.toISOString();
}

function createDemoPasswordDigest(pw) {
  let h = 5381;
  const s = `smartorder:${pw}`;
  for (let i = 0; i < s.length; i++) {
    h = (h * 33) ^ s.charCodeAt(i);
  }
  return `demo_${(h >>> 0).toString(16)}`;
}

export const DEMO_ACCOUNTS = [
  {
    role: "retailer",
    label: "Retailer",
    shop: "Karthik Stores",
    city: "Coimbatore",
    email: "retailer@smartorder.in",
    demoKey: "demo",
  },
  {
    role: "wholesaler",
    label: "Wholesaler",
    shop: "Murugan Agro Traders",
    city: "RS Puram, Coimbatore",
    email: "wholesaler@smartorder.in",
    demoKey: "demo",
  },
  {
    role: "seller",
    label: "Homemade Seller",
    shop: "Amma's Kitchen",
    city: "Race Course, Coimbatore",
    email: "seller@smartorder.in",
    demoKey: "demo",
  },
  {
    role: "entrepreneur",
    label: "Entrepreneur",
    shop: "Priya Ramesh",
    city: "Coimbatore",
    email: "entrepreneur@smartorder.in",
    demoKey: "demo",
  },
];

export function createSeedState() {
  const pwHash = createDemoPasswordDigest("demo");

  return {
    version: 1,
    counters: {
      user: 10,
      product: 30,
      order: 110,
      orderItem: 300,
      notification: 40,
      retailerPrice: 20,
      internalNote: 20,
      homemadeProduct: 20,
      homemadeOrder: 510,
      automationLog: 50,
      businessPlan: 10,
    },
    users: [
      {
        id: 1,
        name: "Karthik Subramanian",
        shop_label: "Karthik Stores",
        email: "retailer@smartorder.in",
        phone: "9842100101",
        password_hash: pwHash,
        role: "retailer",
        city: "Gandhipuram, Coimbatore",
      },
      {
        id: 2,
        name: "Lakshmi Narayanan",
        shop_label: "Lakshmi Provision Store",
        email: "lakshmi@smartorder.in",
        phone: "9842100102",
        password_hash: pwHash,
        role: "retailer",
        city: "Peelamedu, Coimbatore",
      },
      {
        id: 3,
        name: "Murugan Velayutham",
        shop_label: "Murugan Agro Traders",
        email: "wholesaler@smartorder.in",
        phone: "9842200201",
        password_hash: pwHash,
        role: "wholesaler",
        city: "Coimbatore",
      },
      {
        id: 4,
        name: "Senthil Kumar",
        shop_label: "Kongu Grain Mart",
        email: "kongu@smartorder.in",
        phone: "9842200202",
        password_hash: pwHash,
        role: "wholesaler",
        city: "Coimbatore",
      },
      {
        id: 5,
        name: "Meenakshi Sundaram",
        shop_label: "Amma's Kitchen Coimbatore",
        email: "seller@smartorder.in",
        phone: "9842300301",
        password_hash: pwHash,
        role: "seller",
        city: "Race Course, Coimbatore",
      },
      {
        id: 6,
        name: "Priya Ramesh",
        shop_label: "Aspiring Founder",
        email: "entrepreneur@smartorder.in",
        phone: "9842400401",
        password_hash: pwHash,
        role: "entrepreneur",
        city: "Coimbatore",
      },
      {
        id: 7,
        name: "Revathi Balan",
        shop_label: "Coimbatore Spice Co.",
        email: "revathi@smartorder.in",
        phone: "9842300302",
        password_hash: pwHash,
        role: "seller",
        city: "RS Puram, Coimbatore",
      },
    ],
    wholesalerProfiles: [
      {
        user_id: 3,
        shop_name: "Murugan Agro Traders",
        city: "Coimbatore",
        address: "114 DB Road, RS Puram",
        pincode: "641002",
        description: "Bulk rice, pulses, cooking oils, and daily kirana essentials across Coimbatore.",
      },
      {
        user_id: 4,
        shop_name: "Kongu Grain Mart",
        city: "Coimbatore",
        address: "28 Mettupalayam Road, Saibaba Colony",
        pincode: "641011",
        description: "Premium basmati, millets, organic jaggery, and cold-pressed oils.",
      },
    ],
    preferredWholesalers: {
      1: [3, 4],
      2: [3],
    },
    products: [
      // Murugan Agro Traders (user_id: 3)
      { id: 1, wholesaler_id: 3, name: "Ponni Boiled Rice", unit: "kg", category: "Grains & Rice", stock_qty: 420, reorder_level: 100, expiry_date: daysFromNow(180), is_active: true },
      { id: 2, wholesaler_id: 3, name: "Sona Masoori Rice", unit: "kg", category: "Grains & Rice", stock_qty: 85, reorder_level: 100, expiry_date: daysFromNow(150), is_active: true },
      { id: 3, wholesaler_id: 3, name: "White Sugar", unit: "kg", category: "Essentials", stock_qty: 210, reorder_level: 60, expiry_date: daysFromNow(240), is_active: true },
      { id: 4, wholesaler_id: 3, name: "Toor Dal", unit: "kg", category: "Pulses", stock_qty: 42, reorder_level: 50, expiry_date: daysFromNow(90), is_active: true },
      { id: 5, wholesaler_id: 3, name: "Refined Sunflower Oil", unit: "litre", category: "Oils & Ghee", stock_qty: 95, reorder_level: 40, expiry_date: daysFromNow(14), is_active: true },
      { id: 6, wholesaler_id: 3, name: "Crystal Salt", unit: "packet", category: "Essentials", stock_qty: 340, reorder_level: 80, expiry_date: daysFromNow(365), is_active: true },
      { id: 7, wholesaler_id: 3, name: "Whole Wheat Atta", unit: "kg", category: "Flours", stock_qty: 36, reorder_level: 40, expiry_date: daysFromNow(9), is_active: true },
      { id: 8, wholesaler_id: 3, name: "Urad Dal Whole", unit: "kg", category: "Pulses", stock_qty: 68, reorder_level: 30, expiry_date: daysFromNow(110), is_active: true },
      { id: 9, wholesaler_id: 3, name: "Chana Dal", unit: "kg", category: "Pulses", stock_qty: 120, reorder_level: 35, expiry_date: daysFromNow(130), is_active: true },
      { id: 10, wholesaler_id: 3, name: "Cold-Pressed Groundnut Oil", unit: "litre", category: "Oils & Ghee", stock_qty: 18, reorder_level: 25, expiry_date: daysFromNow(21), is_active: true },
      // Kongu Grain Mart (user_id: 4) — isolated!
      { id: 11, wholesaler_id: 4, name: "Basmati Rice Premium", unit: "kg", category: "Grains & Rice", stock_qty: 180, reorder_level: 40, expiry_date: daysFromNow(200), is_active: true },
      { id: 12, wholesaler_id: 4, name: "Organic Jaggery Powder", unit: "kg", category: "Essentials", stock_qty: 90, reorder_level: 25, expiry_date: daysFromNow(45), is_active: true },
      { id: 13, wholesaler_id: 4, name: "Ragi Flour", unit: "kg", category: "Flours", stock_qty: 60, reorder_level: 20, expiry_date: daysFromNow(65), is_active: true },
      { id: 14, wholesaler_id: 4, name: "Mustard Oil", unit: "litre", category: "Oils & Ghee", stock_qty: 45, reorder_level: 15, expiry_date: daysFromNow(120), is_active: true },
    ],
    orders: [
      {
        id: 101,
        retailer_id: 1,
        retailer_name: "Karthik Stores",
        wholesaler_id: 3,
        wholesaler_name: "Murugan Agro Traders",
        status: "delivered",
        created_at: isoDaysAgo(13, 9),
        items: [
          { id: 201, product_id: 1, product_name: "Ponni Boiled Rice", requested_qty: 100, unit: "kg" },
          { id: 202, product_id: 4, product_name: "Toor Dal", requested_qty: 25, unit: "kg" },
          { id: 203, product_id: 5, product_name: "Refined Sunflower Oil", requested_qty: 20, unit: "litre" },
        ],
      },
      {
        id: 102,
        retailer_id: 2,
        retailer_name: "Lakshmi Provision Store",
        wholesaler_id: 3,
        wholesaler_name: "Murugan Agro Traders",
        status: "delivered",
        created_at: isoDaysAgo(10, 11),
        items: [
          { id: 204, product_id: 1, product_name: "Ponni Boiled Rice", requested_qty: 75, unit: "kg" },
          { id: 205, product_id: 3, product_name: "White Sugar", requested_qty: 40, unit: "kg" },
          { id: 206, product_id: 6, product_name: "Crystal Salt", requested_qty: 50, unit: "packet" },
        ],
      },
      {
        id: 103,
        retailer_id: 1,
        retailer_name: "Karthik Stores",
        wholesaler_id: 3,
        wholesaler_name: "Murugan Agro Traders",
        status: "delivered",
        created_at: isoDaysAgo(7, 14),
        items: [
          { id: 207, product_id: 3, product_name: "White Sugar", requested_qty: 50, unit: "kg" },
          { id: 208, product_id: 2, product_name: "Sona Masoori Rice", requested_qty: 50, unit: "kg" },
          { id: 209, product_id: 7, product_name: "Whole Wheat Atta", requested_qty: 30, unit: "kg" },
        ],
      },
      {
        id: 104,
        retailer_id: 2,
        retailer_name: "Lakshmi Provision Store",
        wholesaler_id: 3,
        wholesaler_name: "Murugan Agro Traders",
        status: "packed",
        created_at: isoDaysAgo(3, 10),
        items: [
          { id: 210, product_id: 4, product_name: "Toor Dal", requested_qty: 30, unit: "kg" },
          { id: 211, product_id: 5, product_name: "Refined Sunflower Oil", requested_qty: 15, unit: "litre" },
          { id: 212, product_id: 8, product_name: "Urad Dal Whole", requested_qty: 20, unit: "kg" },
        ],
      },
      {
        id: 105,
        retailer_id: 1,
        retailer_name: "Karthik Stores",
        wholesaler_id: 3,
        wholesaler_name: "Murugan Agro Traders",
        status: "placed",
        created_at: isoDaysAgo(1, 8),
        items: [
          { id: 213, product_id: 1, product_name: "Ponni Boiled Rice", requested_qty: 50, unit: "kg" },
          { id: 214, product_id: 4, product_name: "Toor Dal", requested_qty: 15, unit: "kg" },
          { id: 215, product_id: 3, product_name: "White Sugar", requested_qty: 25, unit: "kg" },
          { id: 216, product_id: 10, product_name: "Cold-Pressed Groundnut Oil", requested_qty: 10, unit: "litre" },
        ],
      },
      {
        id: 106,
        retailer_id: 1,
        retailer_name: "Karthik Stores",
        wholesaler_id: 4,
        wholesaler_name: "Kongu Grain Mart",
        status: "confirmed",
        created_at: isoDaysAgo(2, 16),
        items: [
          { id: 217, product_id: 11, product_name: "Basmati Rice Premium", requested_qty: 25, unit: "kg" },
          { id: 218, product_id: 12, product_name: "Organic Jaggery Powder", requested_qty: 15, unit: "kg" },
        ],
      },
    ],
    // Wholesaler-ONLY private records (strictly hidden from retailers & other wholesalers)
    retailerPrices: [
      { id: 1, wholesaler_id: 3, retailer_id: 1, retailer_name: "Karthik Stores", product_id: 1, product_name: "Ponni Boiled Rice", unit: "kg", unit_price: 54 },
      { id: 2, wholesaler_id: 3, retailer_id: 1, retailer_name: "Karthik Stores", product_id: 4, product_name: "Toor Dal", unit: "kg", unit_price: 148 },
      { id: 3, wholesaler_id: 3, retailer_id: 1, retailer_name: "Karthik Stores", product_id: 3, product_name: "White Sugar", unit: "kg", unit_price: 41 },
      { id: 4, wholesaler_id: 3, retailer_id: 2, retailer_name: "Lakshmi Provision Store", product_id: 1, product_name: "Ponni Boiled Rice", unit: "kg", unit_price: 55 },
      { id: 5, wholesaler_id: 3, retailer_id: 2, retailer_name: "Lakshmi Provision Store", product_id: 5, product_name: "Refined Sunflower Oil", unit: "litre", unit_price: 128 },
      { id: 6, wholesaler_id: 4, retailer_id: 1, retailer_name: "Karthik Stores", product_id: 11, product_name: "Basmati Rice Premium", unit: "kg", unit_price: 92 },
    ],
    internalNotes: [
      {
        id: 1,
        wholesaler_id: 3,
        order_id: 105,
        retailer_name: "Karthik Stores",
        amount_inr: 6975,
        payment_status: "Pending Settlement",
        note: "Regular Friday pickup. Confirm Toor Dal grade A bags before dispatch.",
        created_at: isoDaysAgo(1, 9),
      },
      {
        id: 2,
        wholesaler_id: 3,
        order_id: 104,
        retailer_name: "Lakshmi Provision Store",
        amount_inr: 8240,
        payment_status: "Offline Settled (NEFT)",
        note: "Billed via Tally ref #MAT-2026-441.",
        created_at: isoDaysAgo(3, 12),
      },
      {
        id: 3,
        wholesaler_id: 3,
        order_id: 101,
        retailer_name: "Karthik Stores",
        amount_inr: 11680,
        payment_status: "Offline Settled (Cash)",
        note: "Receipt handed to driver on delivery.",
        created_at: isoDaysAgo(13, 15),
      },
    ],
    // Completely separate Homemade Products Marketplace
    sellerProfiles: [
      {
        user_id: 5,
        store_name: "Amma's Kitchen Coimbatore",
        location: "Race Course, Coimbatore",
        description: "Small-batch traditional Kongu snacks, sun-cured pickles, and festive ghee sweets prepared fresh every morning.",
      },
      {
        user_id: 7,
        store_name: "Coimbatore Spice Co.",
        location: "RS Puram, Coimbatore",
        description: "Crispy evening savories and homemade masala blends crafted without preservatives.",
      },
    ],
    homemadeProducts: [
      {
        id: 1,
        seller_id: 5,
        seller_name: "Amma's Kitchen Coimbatore",
        seller_location: "Race Course, Coimbatore",
        name: "Butter Murukku",
        description: "Crisp hand-twisted rice & urad dal spirals roasted in cold-pressed groundnut oil with white sesame.",
        pack_size: "200g",
        price_inr: 140,
        image_url: "/images/murukku.jpg",
        category: "Savories",
        available: true,
      },
      {
        id: 2,
        seller_id: 5,
        seller_name: "Amma's Kitchen Coimbatore",
        seller_location: "Race Course, Coimbatore",
        name: "Madras Mixture",
        description: "Aromatic spicy mixture loaded with roasted peanuts, crispy boondi, sev, and fried curry leaves.",
        pack_size: "250g",
        price_inr: 125,
        image_url: "/images/mixture.jpg",
        category: "Savories",
        available: true,
      },
      {
        id: 3,
        seller_id: 5,
        seller_name: "Amma's Kitchen Coimbatore",
        seller_location: "Race Course, Coimbatore",
        name: "Mango Pickle (Avakaya)",
        description: "Sun-cured raw mango chunks tossed in stone-ground mustard, Guntur chili, and cold-pressed gingelly oil.",
        pack_size: "1 jar (300g)",
        price_inr: 220,
        image_url: "/images/mango_pickle.jpg",
        category: "Pickles",
        available: true,
      },
      {
        id: 4,
        seller_id: 5,
        seller_name: "Amma's Kitchen Coimbatore",
        seller_location: "Race Course, Coimbatore",
        name: "Motichoor Laddu",
        description: "Melt-in-mouth saffron boondi laddus made with pure cow ghee and topped with slivered pistachios.",
        pack_size: "500g box",
        price_inr: 340,
        image_url: "/images/motichoor_laddu.jpg",
        category: "Sweets",
        available: true,
      },
      {
        id: 5,
        seller_id: 7,
        seller_name: "Coimbatore Spice Co.",
        seller_location: "RS Puram, Coimbatore",
        name: "Pepper Karasev",
        description: "Crunchy Tellicherry black pepper gram flour sev ideal for evening filter coffee.",
        pack_size: "200g",
        price_inr: 115,
        image_url: "/images/mixture.jpg",
        category: "Savories",
        available: true,
      },
      {
        id: 6,
        seller_id: 7,
        seller_name: "Coimbatore Spice Co.",
        seller_location: "RS Puram, Coimbatore",
        name: "Garlic Ribbon Pakoda",
        description: "Thin golden ribbons seasoned with roasted garlic paste and gentle chili heat.",
        pack_size: "250g",
        price_inr: 130,
        image_url: "/images/murukku.jpg",
        category: "Savories",
        available: true,
      },
    ],
    homemadeOrders: [
      {
        id: 501,
        buyer_id: 1,
        buyer_name: "Karthik Subramanian",
        buyer_role: "retailer",
        seller_id: 5,
        seller_name: "Amma's Kitchen Coimbatore",
        fulfillment_type: "Delivery",
        delivery_address: "42 Cross Cut Road, Gandhipuram, Coimbatore",
        payment_method: "Direct UPI on Delivery",
        status: "Preparing",
        total_amount: 485,
        created_at: isoDaysAgo(0, 9),
        items: [
          { product_id: 1, name: "Butter Murukku", pack_size: "200g", qty: 1, price_inr: 140 },
          { product_id: 2, name: "Madras Mixture", pack_size: "250g", qty: 1, price_inr: 125 },
          { product_id: 3, name: "Mango Pickle (Avakaya)", pack_size: "1 jar (300g)", qty: 1, price_inr: 220 },
        ],
      },
      {
        id: 502,
        buyer_id: 3,
        buyer_name: "Murugan Velayutham",
        buyer_role: "wholesaler",
        seller_id: 5,
        seller_name: "Amma's Kitchen Coimbatore",
        fulfillment_type: "Pickup",
        delivery_address: "Pickup from Amma's Kitchen, Race Course",
        payment_method: "Cash on Delivery",
        status: "Delivered",
        total_amount: 340,
        created_at: isoDaysAgo(4, 15),
        items: [
          { product_id: 4, name: "Motichoor Laddu", pack_size: "500g box", qty: 1, price_inr: 340 },
        ],
      },
    ],
    notifications: [
      {
        id: 1,
        user_id: 1,
        title: "Order #103 Delivered",
        message: "Murugan Agro Traders completed delivery of Order #103 (3 items).",
        is_read: false,
        created_at: isoDaysAgo(6, 17),
        kind: "wholesale",
      },
      {
        id: 2,
        user_id: 1,
        title: "Homemade Order #501 Preparing",
        message: "Amma's Kitchen Coimbatore started preparing your homemade order #501.",
        is_read: false,
        created_at: isoDaysAgo(0, 10),
        kind: "homemade",
      },
      {
        id: 3,
        user_id: 3,
        title: "New Order #105 Received",
        message: "Karthik Stores submitted a 4-item grocery list to Murugan Agro Traders.",
        is_read: false,
        created_at: isoDaysAgo(1, 8),
        kind: "wholesale",
      },
      {
        id: 4,
        user_id: 3,
        title: "Low Stock Alert: Toor Dal",
        message: "Toor Dal dropped to 42 kg (reorder level: 50 kg).",
        is_read: false,
        created_at: isoDaysAgo(1, 9),
        kind: "alert",
      },
      {
        id: 5,
        user_id: 5,
        title: "New Homemade Order #501",
        message: "Karthik Subramanian placed a direct order worth ₹485 (Direct UPI on Delivery).",
        is_read: false,
        created_at: isoDaysAgo(0, 9),
        kind: "homemade",
      },
    ],
    automationRules: [
      {
        id: "rule_wholesale_order_placed",
        name: "Wholesale Order Received Alert",
        trigger: "New wholesale order placed",
        action: "Notify assigned wholesaler immediately",
        enabled: true,
      },
      {
        id: "rule_order_status_updated",
        name: "Mark Packed & Status Sync",
        trigger: "Wholesaler clicks Mark Packed & Notify or updates status",
        action: "Send real-time alert to retailer",
        enabled: true,
      },
      {
        id: "rule_low_stock_alert",
        name: "Low-Stock Threshold Monitor",
        trigger: "Product stock drops at or below reorder level",
        action: "Generate low-stock alert for wholesaler",
        enabled: true,
      },
      {
        id: "rule_homemade_order_events",
        name: "Homemade Marketplace Order Sync",
        trigger: "Direct homemade order placed or status changed",
        action: "Notify seller or buyer in their own isolated feed",
        enabled: true,
      },
    ],
    automationLog: [
      {
        id: 1,
        rule_id: "rule_homemade_order_events",
        event: "Homemade Order #501 → Preparing",
        target: "Karthik Subramanian",
        owner_scope: "user:5",
        status: "executed",
        created_at: isoDaysAgo(0, 10),
      },
      {
        id: 2,
        rule_id: "rule_low_stock_alert",
        event: "Low Stock: Toor Dal (42 kg ≤ 50 kg)",
        target: "Murugan Agro Traders",
        owner_scope: "user:3",
        status: "executed",
        created_at: isoDaysAgo(1, 9),
      },
      {
        id: 3,
        rule_id: "rule_wholesale_order_placed",
        event: "Wholesale Order #105 placed (4 items)",
        target: "Murugan Agro Traders",
        owner_scope: "user:3",
        status: "executed",
        created_at: isoDaysAgo(1, 8),
      },
      {
        id: 4,
        rule_id: "rule_order_status_updated",
        event: "Order #104 marked Packed",
        target: "Lakshmi Provision Store",
        owner_scope: "user:3",
        status: "executed",
        created_at: isoDaysAgo(3, 11),
      },
    ],
    savedBusinessPlans: [
      {
        id: 1,
        user_id: 6,
        location: "Coimbatore",
        budget: "₹50,000",
        interest: "Homemade South Indian Snacks & Pickles",
        created_at: isoDaysAgo(5, 11),
        plan: {
          title: "Coimbatore Artisanal Tiffin Snacks Studio",
          summary:
            "A home-kitchen snack and pickle brand serving RS Puram, Saibaba Colony, and IT park employees in Peelamedu with preservative-free Kongu recipes.",
          ideas: [
            {
              name: "Weekly Filter-Coffee Snack Box",
              concept: "Curated 600g combo pack (Murukku, Karasev, Mixture) delivered every Friday to residential apartments.",
              why_it_fits: "High repeat demand in Coimbatore apartment communities with low marketing cost.",
              estimated_startup: "₹28,000",
            },
            {
              name: "Sun-Cured Millet & Pickle Jars",
              concept: "Small-batch mango, lemon, and garlic pickles sold in 300g glass jars via local kirana stores.",
              why_it_fits: "Longer shelf life reduces wastage and maximizes gross margin.",
              estimated_startup: "₹35,000",
            },
            {
              name: "Corporate Tea-Time Supply",
              concept: "Bulk snack pouches supplied to IT offices around Tidel Park and Peelamedu.",
              why_it_fits: "Predictable weekly order volumes once two anchor clients sign on.",
              estimated_startup: "₹45,000",
            },
          ],
          target_customers: [
            "Young families in RS Puram, Race Course & Saibaba Colony",
            "IT professionals in Peelamedu & Saravanampatti",
            "Neighborhood kirana stores looking for high-trust homemade shelves",
          ],
          suggested_products: [
            "Butter Murukku (200g)",
            "Madras Mixture (250g)",
            "Avakaya Mango Pickle (300g jar)",
            "Ragi Ribbon Pakoda (200g)",
            "Mini Festive Motichoor Laddu Box (250g)",
          ],
          cost_breakdown: [
            { item: "FSSAI basic registration & food-grade packaging", amount_inr: "₹8,500", note: "Heat sealer, kraft stand-up pouches, glass jars" },
            { item: "Initial raw materials (bulk wholesale purchase)", amount_inr: "₹18,000", note: "Rice flour, urad dal, cold-pressed oil, spices" },
            { item: "Kitchen tools & digital weighing scale", amount_inr: "₹11,500", note: "Heavy kadai, murukku press, strainers" },
            { item: "Local tasting samples & WhatsApp flyers", amount_inr: "₹6,000", note: "50 apartment sample packs" },
            { item: "Working capital reserve", amount_inr: "₹6,000", note: "Gas, delivery fuel, labels" },
          ],
          marketing_ideas: [
            "Host Sunday tasting stalls inside 3 gated apartments in Peelamedu",
            "List immediately on SmartOrder Homemade Marketplace with fresh batch photos",
            "Offer a ₹199 starter combo box with zero delivery fee for first-time buyers",
            "Collect UPI & WhatsApp reorder reminders every 14 days",
          ],
          action_plan: [
            { phase: "Week 1", timeframe: "Days 1–7", steps: "Finalize 4 core SKUs, source ingredients from RS Puram wholesalers, apply for FSSAI basic registration." },
            { phase: "Week 2", timeframe: "Days 8–14", steps: "Design clean batch labels, shoot daylight product photos, run 25-pack pilot tasting with neighbors." },
            { phase: "Week 3", timeframe: "Days 15–21", steps: "Publish catalog on SmartOrder, open pre-orders for Friday delivery across 2 Coimbatore localities." },
            { phase: "Week 4", timeframe: "Days 22–30", steps: "Review repeat order rate, lock consistent wholesale oil/rice sourcing, approach 3 local cafes or kirana stores." },
          ],
        },
      },
    ],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.products)) {
      const seed = createSeedState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return parsed;
  } catch {
    return createSeedState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors gracefully
  }
  return state;
}

export function resetDemoState() {
  const seed = createSeedState();
  saveState(seed);
  return seed;
}

export function verifyDemoPassword(user, password) {
  return user.password_hash === createDemoPasswordDigest(password);
}

export function hashDemoPassword(password) {
  return createDemoPasswordDigest(password);
}

export function stripUser(u) {
  return {
    id: u.id,
    name: u.name,
    shop_label: u.shop_label || u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    city: u.city || "",
  };
}

export function nextId(state, counterKey) {
  state.counters[counterKey] = (state.counters[counterKey] || 1) + 1;
  return state.counters[counterKey];
}

export function isRuleEnabled(state, ruleId) {
  const rule = state.automationRules.find((r) => r.id === ruleId);
  return rule ? Boolean(rule.enabled) : false;
}

export function logAutomationEvent(state, ruleId, eventText, target, ownerScope) {
  const entry = {
    id: nextId(state, "automationLog"),
    rule_id: ruleId,
    event: eventText,
    target,
    owner_scope: ownerScope,
    status: isRuleEnabled(state, ruleId) ? "executed" : "skipped_disabled",
    created_at: new Date().toISOString(),
  };
  state.automationLog.unshift(entry);
  return entry;
}

export function pushNotification(state, userId, title, message, kind = "wholesale") {
  const notif = {
    id: nextId(state, "notification"),
    user_id: userId,
    title,
    message,
    is_read: false,
    kind,
    created_at: new Date().toISOString(),
  };
  state.notifications.unshift(notif);
  return notif;
}

export function computeDaysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatRelativeTime(iso) {
  if (!iso) return "";
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
