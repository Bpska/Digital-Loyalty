import { jsx, jsxs, Fragment } from "react/jsx-runtime";
import React, { useState, useRef, useEffect } from "react";
import { renderToString } from "react-dom/server";
const business_signup_url = "/register-business";
const business_login_url = "/login";
const confirmed_cities = [];
const city_empty_state = {
  heading: "Bring HeyLane to your city.",
  body: "Tell us where you run your business so the team can discuss availability.",
  cta: "Register your interest",
  href: "/book-demo?intent=city-interest"
};
const config = {
  business_signup_url,
  business_login_url,
  confirmed_cities,
  city_empty_state
};
const pages$1 = [
  {
    id: "home",
    path: "/",
    title: "HeyLane | Billing, Business Tools & Customer Connections",
    description: "Bring billing, stock, daily operations, loyalty and customer conversations together. Explore HeyLane for grocery, retail, restaurants and more.",
    h1: "Run your business. Keep customers close.",
    hero_body: "Billing, stock, daily operations and loyalty — with customer conversations built in.",
    hero_asset: "connected-street",
    primary_cta: {
      label: "Get started",
      href: "/get-started"
    },
    secondary_cta: {
      label: "Book a demo",
      href: "/book-demo"
    },
    sections: [
      {
        id: "summary",
        title: "One workspace for your team. One app for your customers.",
        body: "The tools behind your day, connected to the people who visit your business.",
        items: [
          {
            value: "1",
            label: "connected workspace"
          },
          {
            value: "6",
            label: "business types"
          },
          {
            value: "3",
            label: "setup stages"
          }
        ],
        preview: null,
        links: []
      },
      {
        id: "features",
        title: "The essentials. Explained simply.",
        body: "Choose the tools that fit your daily work.",
        items: [
          {
            id: "billing",
            title: "Bill & collect payments",
            body: "Create clear bills, record payments and keep your sales organised.",
            icon: "billing",
            link: "/platform#billing",
            preview: "billing"
          },
          {
            id: "inventory",
            title: "Know your stock",
            body: "Track items, purchases and expiry so you can plan the next restock.",
            icon: "stock",
            link: "/platform#inventory",
            preview: "inventory"
          },
          {
            id: "customers",
            title: "Keep customer details",
            body: "Keep customer profiles and purchase history together.",
            icon: "customer",
            link: "/platform#customers",
            preview: "customers"
          },
          {
            id: "loyalty",
            title: "Reward repeat visits",
            body: "Set up points, offers and rewards for your business.",
            icon: "loyalty",
            link: "/platform#loyalty",
            preview: "loyalty"
          },
          {
            id: "inbox",
            title: "Message customers directly",
            body: "Reply in HeyLane while customers use the HeyLane app. No switching to WhatsApp.",
            icon: "inbox",
            link: "/platform/customer-inbox",
            preview: "inbox"
          },
          {
            id: "reports",
            title: "See how business is doing",
            body: "Review sales, branches and team access from your workspace.",
            icon: "reports",
            link: "/platform#reports",
            preview: "reports"
          }
        ],
        preview: null,
        links: []
      },
      {
        id: "customer-inbox",
        title: "Your customers can message you. You can reply right here.",
        body: "Customers use the HeyLane app. Your team uses the business inbox. Both stay connected in one place.",
        items: [
          "Answer product enquiries",
          "Follow up on orders",
          "Keep conversations together"
        ],
        preview: "inbox",
        links: [
          {
            label: "Explore the customer inbox",
            href: "/platform/customer-inbox"
          }
        ]
      },
      {
        id: "billing-to-loyalty",
        title: "From the first bill to the next visit.",
        body: "Serve customers today and build a reason for them to return.",
        items: [
          {
            title: "Serve them today.",
            body: "Create bills, record payments and keep your day moving.",
            preview: "billing",
            href: "/platform#billing"
          },
          {
            title: "Give them a reason to return.",
            body: "Set up loyalty and reward repeat visits at your business.",
            preview: "loyalty",
            href: "/platform#loyalty"
          }
        ],
        preview: null,
        links: []
      },
      {
        id: "industries",
        title: "Made for your kind of business.",
        body: "Different daily workflows. One connected platform.",
        items: [
          {
            title: "Grocery & Kirana",
            href: "/industries/grocery-kirana",
            icon: "grocery"
          },
          {
            title: "Retail",
            href: "/industries/retail",
            icon: "retail"
          },
          {
            title: "Restaurants",
            href: "/industries/restaurants",
            icon: "restaurant"
          },
          {
            title: "Hotels",
            href: "/industries/hotels",
            icon: "hotel"
          },
          {
            title: "Pharmacies",
            href: "/industries/pharmacies",
            icon: "pharmacy"
          },
          {
            title: "Clinics",
            href: "/industries/clinics",
            icon: "clinic"
          }
        ],
        preview: null,
        links: []
      },
      {
        id: "availability",
        title: "Currently available",
        body: "Find HeyLane in your city.",
        items: [],
        preview: null,
        links: [
          {
            label: "Don’t see your city? Register your interest",
            href: "/book-demo?intent=city-interest"
          }
        ]
      },
      {
        id: "getting-started",
        title: "Get started in 3 clear stages.",
        body: "From your business details to a workspace for your day.",
        items: [
          {
            title: "Add your business",
            body: "Choose your business type and share your details."
          },
          {
            title: "Set up your workspace",
            body: "Add your catalogue, team and daily tools."
          },
          {
            title: "Start serving & connecting",
            body: "Run your day and welcome customers on HeyLane."
          }
        ],
        preview: null,
        links: []
      },
      {
        id: "closing",
        title: "Your business. Better connected.",
        body: "Bring your daily work and customer relationships into one lane.",
        items: [],
        preview: null,
        links: []
      }
    ],
    faqs: [
      {
        question: "Is HeyLane suitable for my business?",
        answer: "HeyLane is designed for grocery and kirana stores, retail shops, restaurants, hotels, pharmacies and clinics. Explore your industry page or request a demo for your workflow."
      },
      {
        question: "Can grocery and kirana shops use HeyLane?",
        answer: "Yes. Grocery and kirana workflows bring together barcode billing, stock, supplier purchases and customer connections."
      },
      {
        question: "How do customers message my business?",
        answer: "Customers send messages through the HeyLane customer app. Your team reads and replies from the business inbox."
      },
      {
        question: "Is HeyLane available in my city?",
        answer: "Check the current city list on this page. If your city is not listed, share your location through the demo enquiry form so the team can discuss availability."
      }
    ],
    index: true,
    canonical: "https://heylane.in/",
    schema: [
      "WebSite",
      "Organization",
      "WebPage"
    ],
    og_image: "/assets/social/heylane-social.png",
    content_status: "handoff-copy-for-owner-and-CTO-release-review"
  },
  {
    id: "platform",
    path: "/platform",
    title: "Business Management Platform | HeyLane",
    description: "Explore billing, inventory, customer profiles, loyalty, direct messaging and reporting in one connected HeyLane business workspace.",
    h1: "The tools behind your business. Connected.",
    hero_body: "Bill, track stock, manage customers and keep conversations together.",
    hero_asset: "platform",
    primary_cta: {
      label: "Get started",
      href: "/get-started"
    },
    secondary_cta: {
      label: "Book a demo",
      href: "/book-demo"
    },
    sections: [
      {
        id: "billing",
        title: "Bill with confidence.",
        body: "Create clear itemised bills, record payments and keep your sales history organised.",
        items: [
          "Search or scan items",
          "Review quantities and totals",
          "Record payments and share the bill"
        ],
        preview: "billing",
        links: []
      },
      {
        id: "inventory",
        title: "Know what’s on the shelf.",
        body: "Track your catalogue, stock and purchases in one place.",
        items: [
          "View stock by item",
          "Review supplier purchases",
          "Keep expiry information in view where applicable"
        ],
        preview: "inventory",
        links: []
      },
      {
        id: "customers",
        title: "Know your customers.",
        body: "Keep customer details and purchase history alongside your daily work.",
        items: [
          "Customer profiles",
          "Past purchases",
          "Notes and preferences"
        ],
        preview: "customers",
        links: []
      },
      {
        id: "loyalty",
        title: "Give them a reason to return.",
        body: "Create a loyalty programme that fits your business.",
        items: [
          "Points and reward rules",
          "Offers for your customers",
          "A clear view of reward history"
        ],
        preview: "loyalty",
        links: []
      },
      {
        id: "inbox",
        title: "Talk without switching apps.",
        body: "Customers message through the HeyLane app. Your team replies from the business workspace.",
        items: [
          "Product enquiries",
          "Order follow-ups",
          "Conversations in one inbox"
        ],
        preview: "inbox",
        links: [
          {
            label: "Explore the customer inbox",
            href: "/platform/customer-inbox"
          }
        ]
      },
      {
        id: "reports",
        title: "See the whole business.",
        body: "Review the day’s activity, locations and team access.",
        items: [
          "Sales and item reports",
          "Branch views",
          "Roles and permissions"
        ],
        preview: "reports",
        links: []
      },
      {
        id: "industry-tools",
        title: "Tools that fit your industry.",
        body: "Explore the daily workflow for your business type.",
        items: [
          {
            title: "Grocery & Kirana",
            href: "/industries/grocery-kirana",
            icon: "grocery"
          },
          {
            title: "Retail",
            href: "/industries/retail",
            icon: "retail"
          },
          {
            title: "Restaurants",
            href: "/industries/restaurants",
            icon: "restaurant"
          },
          {
            title: "Hotels",
            href: "/industries/hotels",
            icon: "hotel"
          },
          {
            title: "Pharmacies",
            href: "/industries/pharmacies",
            icon: "pharmacy"
          },
          {
            title: "Clinics",
            href: "/industries/clinics",
            icon: "clinic"
          }
        ],
        preview: null,
        links: []
      },
      {
        id: "closing",
        title: "One workspace. A clearer working day.",
        body: "See the tools that matter to your business in a demo.",
        items: [],
        preview: null,
        links: []
      }
    ],
    faqs: [
      {
        question: "Do I need every module?",
        answer: "Your setup should match your business type and the tools you need. Discuss the relevant modules during your demo."
      },
      {
        question: "Can I manage more than one branch?",
        answer: "The platform includes branch views and team access controls. Confirm the right setup for your locations with the HeyLane team."
      },
      {
        question: "Where do I reply to customer messages?",
        answer: "Your team replies from the HeyLane business inbox while customers use the HeyLane app."
      }
    ],
    index: true,
    canonical: "https://heylane.in/platform",
    schema: [
      "WebPage",
      "BreadcrumbList"
    ],
    og_image: "/assets/social/heylane-social.png",
    content_status: "handoff-copy-for-owner-and-CTO-release-review"
  },
  {
    id: "inbox",
    path: "/platform/customer-inbox",
    title: "Direct Customer Messaging & Business Inbox | HeyLane",
    description: "Let customers message your business in the HeyLane app. Read and reply from your business inbox without switching to WhatsApp.",
    h1: "A direct line to your customers.",
    hero_body: "Customers message you in the HeyLane app. Your team replies in the business inbox — without switching to WhatsApp.",
    hero_asset: "inbox",
    primary_cta: {
      label: "Get started",
      href: "/get-started"
    },
    secondary_cta: {
      label: "Book a demo",
      href: "/book-demo"
    },
    sections: [
      {
        id: "conversation",
        title: "One conversation. Two clear views.",
        body: "Your customers use the HeyLane app. Your team uses the business inbox.",
        items: [
          "Answer product enquiries",
          "Follow up on orders",
          "Keep the conversation in one place"
        ],
        preview: "inbox",
        links: []
      },
      {
        id: "connected",
        title: "Connected to the rest of your work.",
        body: "Keep customer conversations alongside the tools you use to run the business.",
        items: [
          "Customer details",
          "Billing workspace",
          "Loyalty programme"
        ],
        preview: null,
        links: [
          {
            label: "Explore the platform",
            href: "/platform"
          }
        ]
      },
      {
        id: "how-it-works",
        title: "Simple for customers. Clear for your team.",
        body: "Start with a direct question and keep the conversation going.",
        items: [
          {
            title: "Customer opens your business",
            body: "They find your business in the HeyLane app."
          },
          {
            title: "They send a message",
            body: "They ask about an item, order or everyday enquiry."
          },
          {
            title: "Your team replies",
            body: "You respond from the business inbox."
          }
        ],
        preview: null,
        links: []
      },
      {
        id: "closing",
        title: "Keep the conversation in your lane.",
        body: "Bring customer questions into your business workspace.",
        items: [],
        preview: null,
        links: []
      }
    ],
    faqs: [
      {
        question: "Do customers need the HeyLane app?",
        answer: "This direct messaging feature connects the HeyLane customer app to the business inbox."
      },
      {
        question: "Do I reply from WhatsApp?",
        answer: "No. Your team replies inside HeyLane. This is a separate in-app conversation."
      },
      {
        question: "Does HeyLane automatically answer customers?",
        answer: "The proposed website describes replies from your team. It does not promise automated or AI replies."
      },
      {
        question: "Can I see this in a demo?",
        answer: "Yes. Request a demo and ask to see customer messaging for your type of business."
      }
    ],
    index: true,
    canonical: "https://heylane.in/platform/customer-inbox",
    schema: [
      "WebPage",
      "BreadcrumbList"
    ],
    og_image: "/assets/social/heylane-social.png",
    content_status: "handoff-copy-for-owner-and-CTO-release-review"
  },
  {
    id: "industries",
    path: "/industries",
    title: "Business Software for 6 Industries | HeyLane",
    description: "Find HeyLane tools for grocery and kirana, retail, restaurants, hotels, pharmacies and clinics. Explore the workflow for your business.",
    h1: "Built around your kind of business.",
    hero_body: "Different daily workflows. One connected way to run them.",
    hero_asset: "connected-street",
    primary_cta: {
      label: "Get started",
      href: "/get-started"
    },
    secondary_cta: {
      label: "Book a demo",
      href: "/book-demo"
    },
    sections: [
      {
        id: "industry-list",
        title: "Find the workflow for your business.",
        body: "Shared essentials, with tools for your type of work.",
        items: [
          {
            title: "Grocery & Kirana",
            body: "Barcode billing, stock, suppliers and customer conversations — together.",
            href: "/industries/grocery-kirana",
            icon: "grocery"
          },
          {
            title: "Retail",
            body: "Bring billing, inventory, customer history and rewards into one workspace.",
            href: "/industries/retail",
            icon: "retail"
          },
          {
            title: "Restaurants",
            body: "Connect tables, kitchen orders, billing and customer relationships.",
            href: "/industries/restaurants",
            icon: "restaurant"
          },
          {
            title: "Hotels",
            body: "Reservations, front desk, guest folios and housekeeping — together.",
            href: "/industries/hotels",
            icon: "hotel"
          },
          {
            title: "Pharmacies",
            body: "Manage pharmacy billing, batches, expiry and purchases in one workspace.",
            href: "/industries/pharmacies",
            icon: "pharmacy"
          },
          {
            title: "Clinics",
            body: "Organise patient administration, visits and billing in one workspace.",
            href: "/industries/clinics",
            icon: "clinic"
          }
        ],
        preview: null,
        links: []
      },
      {
        id: "shared",
        title: "Shared essentials. Industry-specific tools.",
        body: "Billing, customer connections and business visibility sit alongside the tools your industry needs.",
        items: [
          {
            title: "Grocery & Kirana",
            tools: [
              "Bill the everyday essentials, simply.",
              "Know what needs restocking.",
              "From supplier to shelf."
            ]
          },
          {
            title: "Retail",
            tools: [
              "Keep every checkout clear.",
              "See what’s in stock.",
              "Know the customer behind the purchase."
            ]
          },
          {
            title: "Restaurants",
            tools: [
              "Know what’s happening at every table.",
              "Keep kitchen orders clear.",
              "Finish each meal with a simple bill."
            ]
          },
          {
            title: "Hotels",
            tools: [
              "See every booking clearly.",
              "Welcome guests with a clear front desk.",
              "Keep every charge in one folio."
            ]
          },
          {
            title: "Pharmacies",
            tools: [
              "Know each batch, not just each item.",
              "Keep expiry dates in sight.",
              "Make daily billing straightforward."
            ]
          },
          {
            title: "Clinics",
            tools: [
              "Keep administrative details together.",
              "Give each visit a clear place.",
              "Make clinic billing clear."
            ]
          }
        ],
        preview: null,
        links: []
      },
      {
        id: "closing",
        title: "Find your place on HeyLane.",
        body: "Ask for a walkthrough of your daily workflow.",
        items: [],
        preview: null,
        links: []
      }
    ],
    faqs: [
      {
        question: "Is grocery support different from general retail?",
        answer: "The grocery page highlights barcode billing, supplier purchases, stock and expiry alongside customer connections."
      },
      {
        question: "Does every industry use the same modules?",
        answer: "Industry pages show the relevant workflow. Confirm module availability and the setup for your business during your demo."
      },
      {
        question: "Can I see an industry-specific demo?",
        answer: "Yes. Choose your business type in the demo form and tell the team what you want to explore."
      }
    ],
    index: true,
    canonical: "https://heylane.in/industries",
    schema: [
      "WebPage",
      "BreadcrumbList"
    ],
    og_image: "/assets/social/heylane-social.png",
    content_status: "handoff-copy-for-owner-and-CTO-release-review"
  },
  {
    id: "grocery-kirana",
    path: "/industries/grocery-kirana",
    title: "Grocery & Kirana Billing and Stock Software | HeyLane",
    description: "Explore HeyLane for grocery and kirana shops: barcode billing, stock, supplier purchases, loyalty and direct customer messaging.",
    h1: "Keep the counter moving. Keep shelves in sight.",
    hero_body: "Barcode billing, stock, suppliers and customer conversations — together.",
    hero_asset: "grocery",
    primary_cta: {
      label: "Get started",
      href: "/get-started"
    },
    secondary_cta: {
      label: "Book a demo",
      href: "/book-demo"
    },
    sections: [
      {
        id: "billing",
        title: "Bill the everyday essentials, simply.",
        body: "Search or scan items, check quantities and record payment.",
        items: [
          "Barcode search",
          "Clear item list and total",
          "Payment history"
        ],
        preview: "billing",
        links: []
      },
      {
        id: "stock",
        title: "Know what needs restocking.",
        body: "Review your stock, purchases and expiry information.",
        items: [
          "Stock by item",
          "Low-stock view",
          "Purchase and expiry records"
        ],
        preview: "inventory",
        links: []
      },
      {
        id: "suppliers",
        title: "From supplier to shelf.",
        body: "Keep supplier purchases and received items organised.",
        items: [
          "Create a purchase",
          "Receive items",
          "Update stock"
        ],
        preview: "inventory",
        links: []
      },
      {
        id: "messages",
        title: "Let customers ask before they visit.",
        body: "Customers message your shop in the HeyLane app. Your team replies in the business inbox.",
        items: [
          "Answer availability questions",
          "Follow up on orders",
          "Keep conversations together"
        ],
        preview: "inbox",
        links: []
      },
      {
        id: "loyalty",
        title: "Give regulars a reason to return.",
        body: "Keep purchase history and offer a loyalty programme for your shop.",
        items: [
          "Customer profiles",
          "Reward rules",
          "Purchase history"
        ],
        preview: "loyalty",
        links: []
      },
      {
        id: "setup",
        title: "Get started in 3 clear stages.",
        body: "Add your business, set up the relevant tools, then bring your team into the workspace.",
        items: [
          "Add your business",
          "Set up your workspace",
          "Start serving & connecting"
        ],
        preview: null,
        links: []
      },
      {
        id: "closing",
        title: "Your neighbourhood shop. Better connected.",
        body: "Explore the right setup for your business.",
        items: [],
        preview: null,
        links: []
      }
    ],
    faqs: [
      {
        question: "Can I see these tools in a demo?",
        answer: "Yes. Select Grocery & Kirana in the demo form and tell the team which part of your workflow you want to see."
      },
      {
        question: "How do customers contact my business?",
        answer: "Customers use the HeyLane app. Your team reads and replies to enquiries in the business inbox."
      },
      {
        question: "Is HeyLane available in my city?",
        answer: "Check the current city list on the homepage or share your city in the demo form to discuss availability."
      }
    ],
    index: true,
    canonical: "https://heylane.in/industries/grocery-kirana",
    schema: [
      "WebPage",
      "BreadcrumbList"
    ],
    og_image: "/assets/social/heylane-social.png",
    content_status: "handoff-copy-for-owner-and-CTO-release-review"
  },
  {
    id: "retail",
    path: "/industries/retail",
    title: "Retail Billing, Inventory & Customer Loyalty | HeyLane",
    description: "Run retail billing, inventory, customer profiles and loyalty with HeyLane. Keep customer messages alongside your daily store operations.",
    h1: "A smoother checkout. A closer customer connection.",
    hero_body: "Bring billing, inventory, customer history and rewards into one workspace.",
    hero_asset: "retail",
    primary_cta: {
      label: "Get started",
      href: "/get-started"
    },
    secondary_cta: {
      label: "Book a demo",
      href: "/book-demo"
    },
    sections: [
      {
        id: "checkout",
        title: "Keep every checkout clear.",
        body: "Find items, check quantities and record the sale.",
        items: [
          "Product search or barcode",
          "Clear totals",
          "Payment records"
        ],
        preview: "billing",
        links: []
      },
      {
        id: "stock",
        title: "See what’s in stock.",
        body: "Keep your catalogue and stock view organised.",
        items: [
          "Item catalogue",
          "Stock levels",
          "Branch views"
        ],
        preview: "inventory",
        links: []
      },
      {
        id: "customers",
        title: "Know the customer behind the purchase.",
        body: "Review purchase history and customer preferences.",
        items: [
          "Customer details",
          "Past purchases",
          "Reward history"
        ],
        preview: "customers",
        links: []
      },
      {
        id: "messages",
        title: "Reply without leaving your workspace.",
        body: "Answer availability and order questions in the HeyLane inbox.",
        items: [
          "Customer app messages",
          "Replies from your team",
          "One conversation history"
        ],
        preview: "inbox",
        links: []
      },
      {
        id: "outlets",
        title: "A clear view across your outlets.",
        body: "Review branches and give your team the access they need.",
        items: [
          "Branch overview",
          "Roles and permissions",
          "Sales reports"
        ],
        preview: "reports",
        links: []
      },
      {
        id: "setup",
        title: "Get started in 3 clear stages.",
        body: "Add your business, set up the relevant tools, then bring your team into the workspace.",
        items: [
          "Add your business",
          "Set up your workspace",
          "Start serving & connecting"
        ],
        preview: null,
        links: []
      },
      {
        id: "closing",
        title: "From the first purchase to the next visit.",
        body: "Explore the right setup for your business.",
        items: [],
        preview: null,
        links: []
      }
    ],
    faqs: [
      {
        question: "Can I see these tools in a demo?",
        answer: "Yes. Select Retail in the demo form and tell the team which part of your workflow you want to see."
      },
      {
        question: "How do customers contact my business?",
        answer: "Customers use the HeyLane app. Your team reads and replies to enquiries in the business inbox."
      },
      {
        question: "Is HeyLane available in my city?",
        answer: "Check the current city list on the homepage or share your city in the demo form to discuss availability."
      }
    ],
    index: true,
    canonical: "https://heylane.in/industries/retail",
    schema: [
      "WebPage",
      "BreadcrumbList"
    ],
    og_image: "/assets/social/heylane-social.png",
    content_status: "handoff-copy-for-owner-and-CTO-release-review"
  },
  {
    id: "restaurants",
    path: "/industries/restaurants",
    title: "Restaurant Billing, Tables & Kitchen Orders | HeyLane",
    description: "Connect restaurant tables, kitchen orders, billing, loyalty and customer enquiries with the HeyLane business workspace.",
    h1: "From counter to kitchen. Everyone in step.",
    hero_body: "Connect tables, kitchen orders, billing and customer relationships.",
    hero_asset: "restaurant",
    primary_cta: {
      label: "Get started",
      href: "/get-started"
    },
    secondary_cta: {
      label: "Book a demo",
      href: "/book-demo"
    },
    sections: [
      {
        id: "tables",
        title: "Know what’s happening at every table.",
        body: "Review your floor and the status of each table.",
        items: [
          "Available tables",
          "Occupied tables",
          "Service visibility"
        ],
        preview: "tables",
        links: []
      },
      {
        id: "kitchen",
        title: "Keep kitchen orders clear.",
        body: "See the order queue and preparation stages.",
        items: [
          "New orders",
          "Preparing",
          "Ready to serve"
        ],
        preview: "kitchen",
        links: []
      },
      {
        id: "billing",
        title: "Finish each meal with a simple bill.",
        body: "Keep dine-in and takeaway billing organised.",
        items: [
          "Itemised bills",
          "Payment records",
          "Bill history"
        ],
        preview: "billing",
        links: []
      },
      {
        id: "loyalty",
        title: "Bring familiar faces back.",
        body: "Set up rewards for repeat visits at your restaurant.",
        items: [
          "Customer profiles",
          "Points and rewards",
          "Reward history"
        ],
        preview: "loyalty",
        links: []
      },
      {
        id: "messages",
        title: "Answer customers inside HeyLane.",
        body: "Let guests ask everyday questions through the customer app.",
        items: [
          "Opening-hour enquiries",
          "Order follow-ups",
          "Replies from your team"
        ],
        preview: "inbox",
        links: []
      },
      {
        id: "setup",
        title: "Get started in 3 clear stages.",
        body: "Add your business, set up the relevant tools, then bring your team into the workspace.",
        items: [
          "Add your business",
          "Set up your workspace",
          "Start serving & connecting"
        ],
        preview: null,
        links: []
      },
      {
        id: "closing",
        title: "Good service starts with a connected team.",
        body: "Explore the right setup for your business.",
        items: [],
        preview: null,
        links: []
      }
    ],
    faqs: [
      {
        question: "Can I see these tools in a demo?",
        answer: "Yes. Select Restaurants in the demo form and tell the team which part of your workflow you want to see."
      },
      {
        question: "How do customers contact my business?",
        answer: "Customers use the HeyLane app. Your team reads and replies to enquiries in the business inbox."
      },
      {
        question: "Is HeyLane available in my city?",
        answer: "Check the current city list on the homepage or share your city in the demo form to discuss availability."
      }
    ],
    index: true,
    canonical: "https://heylane.in/industries/restaurants",
    schema: [
      "WebPage",
      "BreadcrumbList"
    ],
    og_image: "/assets/social/heylane-social.png",
    content_status: "handoff-copy-for-owner-and-CTO-release-review"
  },
  {
    id: "hotels",
    path: "/industries/hotels",
    title: "Hotel Management, Reservations & Front Desk | HeyLane",
    description: "Organise reservations, front desk work, guest folios, housekeeping and guest messages with HeyLane for hotels.",
    h1: "Connect the details behind every stay.",
    hero_body: "Reservations, front desk, guest folios and housekeeping — together.",
    hero_asset: "hotel",
    primary_cta: {
      label: "Get started",
      href: "/get-started"
    },
    secondary_cta: {
      label: "Book a demo",
      href: "/book-demo"
    },
    sections: [
      {
        id: "reservations",
        title: "See every booking clearly.",
        body: "View reservations and room status on a clear timeline.",
        items: [
          "Reservation overview",
          "Room views",
          "Stay dates"
        ],
        preview: "reservations",
        links: []
      },
      {
        id: "front-desk",
        title: "Welcome guests with a clear front desk.",
        body: "Keep arrivals, departures and room status organised.",
        items: [
          "Check-in details",
          "Check-out workflow",
          "Room status"
        ],
        preview: "housekeeping",
        links: []
      },
      {
        id: "folios",
        title: "Keep every charge in one folio.",
        body: "Review room charges, services and payments together.",
        items: [
          "Guest folio",
          "Itemised charges",
          "Payment records"
        ],
        preview: "folio",
        links: []
      },
      {
        id: "housekeeping",
        title: "Keep the next room ready.",
        body: "Give your team a clear view of cleaning and occupancy status.",
        items: [
          "Room status",
          "Housekeeping progress",
          "Team visibility"
        ],
        preview: "housekeeping",
        links: []
      },
      {
        id: "messages",
        title: "A direct conversation with your guests.",
        body: "Answer everyday enquiries through the HeyLane inbox.",
        items: [
          "Pre-visit questions",
          "Guest messages",
          "Replies from your team"
        ],
        preview: "inbox",
        links: []
      },
      {
        id: "setup",
        title: "Get started in 3 clear stages.",
        body: "Add your business, set up the relevant tools, then bring your team into the workspace.",
        items: [
          "Add your business",
          "Set up your workspace",
          "Start serving & connecting"
        ],
        preview: null,
        links: []
      },
      {
        id: "closing",
        title: "A clearer working day. A more connected stay.",
        body: "Explore the right setup for your business.",
        items: [],
        preview: null,
        links: []
      }
    ],
    faqs: [
      {
        question: "Can I see these tools in a demo?",
        answer: "Yes. Select Hotels in the demo form and tell the team which part of your workflow you want to see."
      },
      {
        question: "How do customers contact my business?",
        answer: "Customers use the HeyLane app. Your team reads and replies to enquiries in the business inbox."
      },
      {
        question: "Is HeyLane available in my city?",
        answer: "Check the current city list on the homepage or share your city in the demo form to discuss availability."
      }
    ],
    index: true,
    canonical: "https://heylane.in/industries/hotels",
    schema: [
      "WebPage",
      "BreadcrumbList"
    ],
    og_image: "/assets/social/heylane-social.png",
    content_status: "handoff-copy-for-owner-and-CTO-release-review"
  },
  {
    id: "pharmacies",
    path: "/industries/pharmacies",
    title: "Pharmacy Billing, Batch Stock & Expiry Tools | HeyLane",
    description: "Explore pharmacy billing, batch stock, expiry views, supplier purchases and customer enquiries with HeyLane.",
    h1: "Clarity behind every counter.",
    hero_body: "Manage pharmacy billing, batches, expiry and purchases in one workspace.",
    hero_asset: "pharmacy",
    primary_cta: {
      label: "Get started",
      href: "/get-started"
    },
    secondary_cta: {
      label: "Book a demo",
      href: "/book-demo"
    },
    sections: [
      {
        id: "batches",
        title: "Know each batch, not just each item.",
        body: "Keep stock quantities and expiry information linked to batches.",
        items: [
          "Batch identifiers",
          "Available quantities",
          "Expiry details"
        ],
        preview: "batches",
        links: []
      },
      {
        id: "expiry",
        title: "Keep expiry dates in sight.",
        body: "Review upcoming expiry and stock that needs attention.",
        items: [
          "Expiry overview",
          "Stock review",
          "Item details"
        ],
        preview: "batches",
        links: []
      },
      {
        id: "billing",
        title: "Make daily billing straightforward.",
        body: "Choose items and batches, review quantities and record the bill.",
        items: [
          "Item search",
          "Batch selection",
          "Payment records"
        ],
        preview: "billing",
        links: []
      },
      {
        id: "purchasing",
        title: "Keep supplier purchases organised.",
        body: "Record purchases and received stock in your workspace.",
        items: [
          "Supplier purchases",
          "Received quantities",
          "Purchase history"
        ],
        preview: "inventory",
        links: []
      },
      {
        id: "messages",
        title: "Let customers ask before they visit.",
        body: "Use the business inbox for everyday product-availability enquiries.",
        items: [
          "Availability questions",
          "Replies from your team",
          "Conversation history"
        ],
        preview: "inbox",
        links: []
      },
      {
        id: "setup",
        title: "Get started in 3 clear stages.",
        body: "Add your business, set up the relevant tools, then bring your team into the workspace.",
        items: [
          "Add your business",
          "Set up your workspace",
          "Start serving & connecting"
        ],
        preview: null,
        links: []
      },
      {
        id: "closing",
        title: "Bring more clarity to your pharmacy’s day.",
        body: "Explore the right setup for your business.",
        items: [],
        preview: null,
        links: []
      }
    ],
    faqs: [
      {
        question: "Can I see these tools in a demo?",
        answer: "Yes. Select Pharmacies in the demo form and tell the team which part of your workflow you want to see."
      },
      {
        question: "How do customers contact my business?",
        answer: "Customers use the HeyLane app. Your team reads and replies to enquiries in the business inbox."
      },
      {
        question: "Is HeyLane available in my city?",
        answer: "Check the current city list on the homepage or share your city in the demo form to discuss availability."
      }
    ],
    index: true,
    canonical: "https://heylane.in/industries/pharmacies",
    schema: [
      "WebPage",
      "BreadcrumbList"
    ],
    og_image: "/assets/social/heylane-social.png",
    content_status: "handoff-copy-for-owner-and-CTO-release-review"
  },
  {
    id: "clinics",
    path: "/industries/clinics",
    title: "Clinic Administration, Visits & Billing Tools | HeyLane",
    description: "Organise clinic administration, patient details, visits, billing, collections and everyday enquiries with HeyLane.",
    h1: "A simpler day behind the care.",
    hero_body: "Organise patient administration, visits and billing in one workspace.",
    hero_asset: "clinic",
    primary_cta: {
      label: "Get started",
      href: "/get-started"
    },
    secondary_cta: {
      label: "Book a demo",
      href: "/book-demo"
    },
    sections: [
      {
        id: "patients",
        title: "Keep administrative details together.",
        body: "Maintain an organised patient directory for the administrative team.",
        items: [
          "Patient directory",
          "Contact details",
          "Visit references"
        ],
        preview: "customers",
        links: []
      },
      {
        id: "visits",
        title: "Give each visit a clear place.",
        body: "Review the daily visit list and administrative status.",
        items: [
          "Waiting visits",
          "In-progress visits",
          "Completed visits"
        ],
        preview: "visits",
        links: []
      },
      {
        id: "billing",
        title: "Make clinic billing clear.",
        body: "Create itemised service bills and record payments.",
        items: [
          "Service line items",
          "Clear totals",
          "Payment history"
        ],
        preview: "billing",
        links: []
      },
      {
        id: "reports",
        title: "See the administrative side.",
        body: "Review visit activity and collections from your workspace.",
        items: [
          "Visit counts",
          "Collections",
          "Daily overview"
        ],
        preview: "reports",
        links: []
      },
      {
        id: "messages",
        title: "Answer everyday enquiries inside HeyLane.",
        body: "Use the inbox for opening hours and other administrative questions.",
        items: [
          "Everyday enquiries",
          "Replies from your team",
          "Conversation history"
        ],
        preview: "inbox",
        links: []
      },
      {
        id: "setup",
        title: "Get started in 3 clear stages.",
        body: "Add your business, set up the relevant tools, then bring your team into the workspace.",
        items: [
          "Add your business",
          "Set up your workspace",
          "Start serving & connecting"
        ],
        preview: null,
        links: []
      },
      {
        id: "closing",
        title: "More organised work. More room for care.",
        body: "Explore the right setup for your business.",
        items: [],
        preview: null,
        links: []
      }
    ],
    faqs: [
      {
        question: "Can I see these tools in a demo?",
        answer: "Yes. Select Clinics in the demo form and tell the team which part of your workflow you want to see."
      },
      {
        question: "How do customers contact my business?",
        answer: "Customers use the HeyLane app. Your team reads and replies to enquiries in the business inbox."
      },
      {
        question: "Is HeyLane available in my city?",
        answer: "Check the current city list on the homepage or share your city in the demo form to discuss availability."
      }
    ],
    index: true,
    canonical: "https://heylane.in/industries/clinics",
    schema: [
      "WebPage",
      "BreadcrumbList"
    ],
    og_image: "/assets/social/heylane-social.png",
    content_status: "handoff-copy-for-owner-and-CTO-release-review"
  },
  {
    id: "about",
    path: "/about",
    title: "About HeyLane | One Connected Lane for Business",
    description: "Learn how HeyLane connects everyday business tools with customer discovery, rewards and direct conversations.",
    h1: "Good businesses deserve a better everyday.",
    hero_body: "We bring the work behind a business and the people around it into one connected lane.",
    hero_asset: "connected-street",
    primary_cta: {
      label: "Get started",
      href: "/get-started"
    },
    secondary_cta: {
      label: "Book a demo",
      href: "/book-demo"
    },
    sections: [
      {
        id: "why",
        title: "Why HeyLane exists.",
        body: "Running a business has many moving parts. Your tools should help them work together.",
        items: [
          "Billing and stock",
          "Customers and conversations",
          "Teams and daily operations"
        ],
        preview: null,
        links: []
      },
      {
        id: "two-sides",
        title: "Two sides. One shared lane.",
        body: "HeyLane Business supports the work behind the counter. The customer app helps people discover, earn rewards and stay connected.",
        items: [
          {
            title: "HeyLane Business",
            body: "Billing, stock, team access, reports and the business inbox.",
            href: "/platform"
          },
          {
            title: "HeyLane customer app",
            body: "Discover businesses, view participating rewards and send messages.",
            href: "/customer-app"
          }
        ],
        preview: null,
        links: []
      },
      {
        id: "principles",
        title: "What guides us.",
        body: "Practical tools with a clear purpose.",
        items: [
          "Clear everyday tools",
          "Useful customer connections",
          "Room for different businesses"
        ],
        preview: null,
        links: []
      },
      {
        id: "community",
        title: "Made for the neighbourhood around you.",
        body: "From grocery counters and local shops to restaurants, hotels, pharmacies and clinics.",
        items: [
          {
            title: "Grocery & Kirana",
            href: "/industries/grocery-kirana",
            icon: "grocery"
          },
          {
            title: "Retail",
            href: "/industries/retail",
            icon: "retail"
          },
          {
            title: "Restaurants",
            href: "/industries/restaurants",
            icon: "restaurant"
          },
          {
            title: "Hotels",
            href: "/industries/hotels",
            icon: "hotel"
          },
          {
            title: "Pharmacies",
            href: "/industries/pharmacies",
            icon: "pharmacy"
          },
          {
            title: "Clinics",
            href: "/industries/clinics",
            icon: "clinic"
          }
        ],
        preview: null,
        links: []
      },
      {
        id: "messages",
        title: "Conversations belong alongside the work.",
        body: "Your business and your customers stay connected through HeyLane.",
        items: [
          "Customer app messages",
          "Business inbox replies"
        ],
        preview: "inbox",
        links: []
      },
      {
        id: "closing",
        title: "Build your next chapter with HeyLane.",
        body: "Explore the tools and workflow for your business.",
        items: [],
        preview: null,
        links: []
      }
    ],
    faqs: [],
    index: true,
    canonical: "https://heylane.in/about",
    schema: [
      "WebPage",
      "BreadcrumbList"
    ],
    og_image: "/assets/social/heylane-social.png",
    content_status: "handoff-copy-for-owner-and-CTO-release-review"
  },
  {
    id: "customer-app",
    path: "/customer-app",
    title: "HeyLane Customer App | Discover, Earn Rewards & Message",
    description: "Discover local businesses, view participating rewards and message businesses directly through the HeyLane customer app.",
    h1: "Your favourite places. A closer connection.",
    hero_body: "Discover local businesses, keep your rewards together and message them in HeyLane.",
    hero_asset: "customer-app",
    primary_cta: {
      label: "Explore the experience",
      href: "#discover"
    },
    secondary_cta: {
      label: "Bring your business to HeyLane",
      href: "/get-started"
    },
    sections: [
      {
        id: "discover",
        title: "Find businesses around you.",
        body: "Explore the places that fit your day. Availability depends on participating businesses in your area.",
        items: [
          "Grocery & kirana",
          "Retail shops",
          "Cafes and more"
        ],
        preview: null,
        links: []
      },
      {
        id: "rewards",
        title: "Keep rewards in one place.",
        body: "See points and available rewards from participating businesses. Reward rules belong to each business.",
        items: [
          "Participating programmes",
          "Reward progress",
          "Available rewards"
        ],
        preview: "loyalty",
        links: []
      },
      {
        id: "messages",
        title: "Ask the business directly.",
        body: "Send everyday enquiries from the app. Businesses read and reply through their HeyLane inbox.",
        items: [
          "Ask about availability",
          "Follow up on your visit",
          "Keep the conversation together"
        ],
        preview: "inbox",
        links: []
      },
      {
        id: "both-sides",
        title: "Connected on both sides.",
        body: "One platform connects the customer app and the business workspace.",
        items: [],
        preview: "inbox",
        links: []
      },
      {
        id: "how",
        title: "Discover. Visit. Stay connected.",
        body: "Find a business, visit it and keep the connection through HeyLane.",
        items: [
          "Discover",
          "Visit",
          "Stay connected"
        ],
        preview: null,
        links: []
      },
      {
        id: "closing",
        title: "Bring your business into the conversation.",
        body: "Run your day and connect with customers on HeyLane.",
        items: [],
        preview: null,
        links: []
      }
    ],
    faqs: [
      {
        question: "Does every business offer rewards?",
        answer: "No. Rewards depend on the programmes set up by participating businesses. Check the details shown for that business."
      },
      {
        question: "Where do my messages go?",
        answer: "Your message goes to the business inbox in HeyLane, where the business team can reply."
      },
      {
        question: "Where can I download the app?",
        answer: "Download links will be shown only after the official store listings are confirmed. Ask the HeyLane team for current availability."
      }
    ],
    index: true,
    canonical: "https://heylane.in/customer-app",
    schema: [
      "WebPage",
      "BreadcrumbList"
    ],
    og_image: "/assets/social/heylane-social.png",
    content_status: "handoff-copy-for-owner-and-CTO-release-review"
  },
  {
    id: "book-demo",
    path: "/book-demo",
    title: "Book a HeyLane Demo for Your Business",
    description: "Tell us your business type, city and daily needs. Request a HeyLane walkthrough focused on the tools and workflows that matter to you.",
    h1: "See HeyLane through your business.",
    hero_body: "Tell us what you do. We’ll discuss the tools and workflows that matter to you.",
    hero_asset: "onboarding",
    primary_cta: {
      label: "Request a demo",
      href: "#demo-form"
    },
    secondary_cta: {
      label: "Book a demo",
      href: "/book-demo"
    },
    sections: [
      {
        id: "demo-form",
        title: "Request a demo",
        body: "Share your details and the parts of your workflow you want to explore.",
        items: [],
        preview: null,
        links: []
      },
      {
        id: "what-we-cover",
        title: "A demo focused on what you need.",
        body: "Explore the setup for your business.",
        items: [
          "Your daily workflow",
          "Your industry tools",
          "Your customer connections"
        ],
        preview: null,
        links: []
      },
      {
        id: "next",
        title: "What happens next?",
        body: "We use your enquiry to discuss a relevant walkthrough.",
        items: [
          "Share your details",
          "Discuss your business",
          "Explore the right setup"
        ],
        preview: null,
        links: []
      },
      {
        id: "city-interest",
        title: "Want to bring HeyLane to your city?",
        body: "Tell us your location in the form so the team can discuss availability.",
        items: [],
        preview: null,
        links: []
      },
      {
        id: "closing",
        title: "A clearer view starts with a conversation.",
        body: "Request a walkthrough for your business.",
        items: [],
        preview: null,
        links: []
      }
    ],
    faqs: [
      {
        question: "Can the demo focus on grocery and kirana?",
        answer: "Yes. Choose Grocery & Kirana in the form and tell the team which tools you need."
      },
      {
        question: "Does submitting the form book a time?",
        answer: "The form sends an enquiry. A scheduled appointment is confirmed separately by the team."
      },
      {
        question: "Can I ask about multiple locations?",
        answer: "Yes. Include your number of locations and the workflow you want to discuss."
      }
    ],
    index: true,
    canonical: "https://heylane.in/book-demo",
    schema: [
      "WebPage",
      "BreadcrumbList"
    ],
    og_image: "/assets/social/heylane-social.png",
    content_status: "handoff-copy-for-owner-and-CTO-release-review"
  },
  {
    id: "get-started",
    path: "/get-started",
    title: "Get Started with HeyLane Business",
    description: "Start your HeyLane business setup or request a guided walkthrough of the tools for your business.",
    h1: "Your business starts here.",
    hero_body: "Choose your business type and begin the setup that fits your daily work.",
    hero_asset: "onboarding",
    primary_cta: {
      label: "Get started",
      href: "/get-started"
    },
    secondary_cta: {
      label: "Book a demo",
      href: "/book-demo"
    },
    sections: [
      {
        id: "entry",
        title: "Start your business setup",
        body: "Use the verified business-app signup destination when available. Until then, the approved fallback is a guided setup enquiry through Book a Demo.",
        items: [],
        preview: null,
        links: []
      },
      {
        id: "next",
        title: "What you’ll set up next.",
        body: "Bring the essentials into your workspace.",
        items: [
          "Add your catalogue",
          "Set up your team",
          "Connect with customers"
        ],
        preview: null,
        links: []
      }
    ],
    faqs: [],
    index: false,
    canonical: "https://heylane.in/get-started",
    schema: [
      "WebPage"
    ],
    og_image: "/assets/social/heylane-social.png",
    content_status: "handoff-copy-for-owner-and-CTO-release-review",
    implementation_note: "This visual is an entry concept. Do not create a separate password store or collect passwords in a lead form. Link to the verified existing signup flow; otherwise route Get started to /book-demo?intent=onboarding."
  }
];
const content = {
  pages: pages$1
};
const pages = {
  "/": {
    product_previews: [
      "billing",
      "customers",
      "inbox",
      "inventory",
      "loyalty",
      "reports"
    ],
    source_of_text: "content/pages.json#home",
    reference_image: "references/home.png",
    hero_key: "home",
    hero_svg_faithful: "assets/illustrations/svg-faithful/home.svg",
    width: 1774,
    height: 887,
    responsive: "Same approved scene at responsive resolutions; contain, never crop. HTML reflows independently."
  },
  "/platform": {
    product_previews: [
      "billing",
      "customers",
      "inbox",
      "inventory",
      "loyalty",
      "reports"
    ],
    source_of_text: "content/pages.json#platform",
    reference_image: "references/platform.png",
    hero_key: "platform",
    hero_svg_faithful: "assets/illustrations/svg-faithful/platform.svg",
    width: 1774,
    height: 887,
    responsive: "Same approved scene at responsive resolutions; contain, never crop. HTML reflows independently."
  },
  "/platform/customer-inbox": {
    product_previews: [
      "inbox"
    ],
    source_of_text: "content/pages.json#inbox",
    reference_image: "references/inbox.png",
    hero_key: "inbox",
    hero_svg_faithful: "assets/illustrations/svg-faithful/inbox.svg",
    width: 1536,
    height: 1024,
    responsive: "Same approved scene at responsive resolutions; contain, never crop. HTML reflows independently."
  },
  "/industries": {
    product_previews: [],
    source_of_text: "content/pages.json#industries",
    reference_image: "references/industries.png",
    hero_key: "industries",
    hero_svg_faithful: "assets/illustrations/svg-faithful/industries.svg",
    width: 1774,
    height: 887,
    responsive: "Same approved scene at responsive resolutions; contain, never crop. HTML reflows independently."
  },
  "/industries/grocery-kirana": {
    product_previews: [
      "billing",
      "inbox",
      "inventory",
      "loyalty"
    ],
    source_of_text: "content/pages.json#grocery-kirana",
    reference_image: "references/grocery-kirana.png",
    hero_key: "grocery",
    hero_svg_faithful: "assets/illustrations/svg-faithful/grocery.svg",
    width: 1536,
    height: 1024,
    responsive: "Same approved scene at responsive resolutions; contain, never crop. HTML reflows independently."
  },
  "/industries/retail": {
    product_previews: [
      "billing",
      "customers",
      "inbox",
      "inventory",
      "reports"
    ],
    source_of_text: "content/pages.json#retail",
    reference_image: "references/retail.png",
    hero_key: "retail",
    hero_svg_faithful: "assets/illustrations/svg-faithful/retail.svg",
    width: 1536,
    height: 1024,
    responsive: "Same approved scene at responsive resolutions; contain, never crop. HTML reflows independently."
  },
  "/industries/restaurants": {
    product_previews: [
      "billing",
      "inbox",
      "kitchen",
      "loyalty",
      "tables"
    ],
    source_of_text: "content/pages.json#restaurants",
    reference_image: "references/restaurants.png",
    hero_key: "restaurant",
    hero_svg_faithful: "assets/illustrations/svg-faithful/restaurant.svg",
    width: 1536,
    height: 1024,
    responsive: "Same approved scene at responsive resolutions; contain, never crop. HTML reflows independently."
  },
  "/industries/hotels": {
    product_previews: [
      "folio",
      "housekeeping",
      "inbox",
      "reservations"
    ],
    source_of_text: "content/pages.json#hotels",
    reference_image: "references/hotels.png",
    hero_key: "hotel",
    hero_svg_faithful: "assets/illustrations/svg-faithful/hotel.svg",
    width: 1536,
    height: 1024,
    responsive: "Same approved scene at responsive resolutions; contain, never crop. HTML reflows independently."
  },
  "/industries/pharmacies": {
    product_previews: [
      "batches",
      "billing",
      "inbox",
      "inventory"
    ],
    source_of_text: "content/pages.json#pharmacies",
    reference_image: "references/pharmacies.png",
    hero_key: "pharmacy",
    hero_svg_faithful: "assets/illustrations/svg-faithful/pharmacy.svg",
    width: 1536,
    height: 1024,
    responsive: "Same approved scene at responsive resolutions; contain, never crop. HTML reflows independently."
  },
  "/industries/clinics": {
    product_previews: [
      "billing",
      "customers",
      "inbox",
      "reports",
      "visits"
    ],
    source_of_text: "content/pages.json#clinics",
    reference_image: "references/clinics.png",
    hero_key: "clinic",
    hero_svg_faithful: "assets/illustrations/svg-faithful/clinic.svg",
    width: 1536,
    height: 1024,
    responsive: "Same approved scene at responsive resolutions; contain, never crop. HTML reflows independently."
  },
  "/about": {
    product_previews: [
      "inbox"
    ],
    source_of_text: "content/pages.json#about",
    reference_image: "references/about.png",
    hero_key: "about",
    hero_svg_faithful: "assets/illustrations/svg-faithful/about.svg",
    width: 1568,
    height: 1003,
    responsive: "Same approved scene at responsive resolutions; contain, never crop. HTML reflows independently."
  },
  "/customer-app": {
    product_previews: [
      "inbox",
      "loyalty"
    ],
    source_of_text: "content/pages.json#customer-app",
    reference_image: "references/customer-app.png",
    hero_key: "customer-app",
    hero_svg_faithful: "assets/illustrations/svg-faithful/customer-app.svg",
    width: 1536,
    height: 1024,
    responsive: "Same approved scene at responsive resolutions; contain, never crop. HTML reflows independently."
  },
  "/book-demo": {
    product_previews: [],
    source_of_text: "content/pages.json#book-demo",
    reference_image: "references/book-demo.png",
    hero_key: "book-demo",
    hero_svg_faithful: "assets/illustrations/svg-faithful/book-demo.svg",
    width: 1536,
    height: 1024,
    responsive: "Same approved scene at responsive resolutions; contain, never crop. HTML reflows independently."
  },
  "/get-started": {
    product_previews: [],
    source_of_text: "content/pages.json#get-started",
    reference_image: "references/get-started.png",
    hero_key: "get-started",
    hero_svg_faithful: "assets/illustrations/svg-faithful/get-started.svg",
    width: 1536,
    height: 1024,
    responsive: "Same approved scene at responsive resolutions; contain, never crop. HTML reflows independently."
  }
};
const assetMap = {
  pages
};
const previewDimensions = {
  batches: [760, 460],
  "billing-compact": [360, 300],
  billing: [760, 460],
  "customer-phone-chat": [280, 530],
  "customer-phone-discovery": [280, 530],
  customers: [760, 460],
  folio: [760, 460],
  housekeeping: [760, 460],
  inbox: [760, 460],
  inventory: [760, 460],
  kitchen: [760, 460],
  "loyalty-card": [360, 270],
  loyalty: [760, 460],
  "messaging-pair": [1080, 490],
  reports: [760, 460],
  reservations: [760, 460],
  tables: [760, 460],
  visits: [760, 460]
};
function assetsForRoute(route) {
  const entry = assetMap.pages[route];
  if (!entry) throw new Error(`No v2 artwork mapping registered for ${route}`);
  return entry;
}
function ResponsiveIllustration({ route, alt = "", priority = false, className = "" }) {
  const entry = assetsForRoute(route);
  return /* @__PURE__ */ jsx(
    "img",
    {
      className: `responsive-illustration hl-art ${className}`.trim(),
      src: `/${entry.hero_svg_faithful}`,
      alt,
      width: entry.width,
      height: entry.height,
      loading: priority ? "eager" : "lazy",
      fetchpriority: priority ? "high" : "auto",
      decoding: "async"
    }
  );
}
function ProductPreview({ route, name, alt = "" }) {
  const entry = assetsForRoute(route);
  if (!entry.product_previews.includes(name) && !previewDimensions[name]) {
    throw new Error(`Product preview "${name}" is not available for ${route}`);
  }
  const [width, height] = previewDimensions[name] || [760, 460];
  return /* @__PURE__ */ jsxs("figure", { className: "product-preview hl-product-figure", children: [
    /* @__PURE__ */ jsx("img", { src: `/assets/product-previews/${name}.svg`, width, height, alt, loading: "lazy", decoding: "async" }),
    /* @__PURE__ */ jsx("figcaption", { children: "Illustrative product view · Sample data" })
  ] });
}
const configuredSystemAppUrl = "".trim().replace(/\/+$/, "");
const systemAppOrigin = configuredSystemAppUrl || "";
function systemAppUrl(path) {
  if (!path || /^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return systemAppOrigin ? `${systemAppOrigin}${normalizedPath}` : normalizedPath;
}
const home = content.pages.find((page) => page.id === "home");
const section = (id) => home.sections.find((item) => item.id === id);
const summary = section("summary");
const featureSection = section("features");
const inboxSection = section("customer-inbox");
const journeySection = section("billing-to-loyalty");
const industrySection = section("industries");
const availabilitySection = section("availability");
const setupSection = section("getting-started");
const closingSection = section("closing");
function OfficialIcon$1({ name, className = "inline-icon", ...props }) {
  return /* @__PURE__ */ jsx("svg", { className, "aria-hidden": "true", ...props, children: /* @__PURE__ */ jsx("use", { href: `/assets/icons/sprite.svg#icon-${name}` }) });
}
function ArrowRight$1(props) {
  return /* @__PURE__ */ jsx(OfficialIcon$1, { name: "arrow", ...props });
}
function ChevronDown$1(props) {
  return /* @__PURE__ */ jsx(OfficialIcon$1, { name: "chevron", ...props });
}
function Menu(props) {
  return /* @__PURE__ */ jsx(OfficialIcon$1, { name: "menu", ...props });
}
function X(props) {
  return /* @__PURE__ */ jsx(OfficialIcon$1, { name: "close", ...props });
}
function Icon({ name }) {
  return /* @__PURE__ */ jsx(OfficialIcon$1, { name, className: "hl-icon" });
}
function Arrow() {
  return /* @__PURE__ */ jsx(ArrowRight$1, { "aria-hidden": "true", size: 18 });
}
function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState(null);
  const menuButton = useRef(null);
  const liveCities = config.confirmed_cities.filter((c) => c.verified && c.status === "live");
  const demoUrl = "/book-demo";
  const startUrl2 = systemAppUrl(config.business_signup_url) || "/book-demo?intent=onboarding";
  const loginUrl2 = systemAppUrl(config.business_login_url);
  useEffect(() => {
    if (!menuOpen) return;
    const keydown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
      if (event.key === "Tab") {
        const nodes = document.querySelectorAll("#mobile-menu a, #mobile-menu button");
        if (!nodes.length) return;
        const first = nodes[0], last = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        }
        if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  }, [menuOpen]);
  return /* @__PURE__ */ jsxs("div", { className: "page", children: [
    /* @__PURE__ */ jsx("a", { className: "skip-link", href: "#main", children: "Skip to main content" }),
    /* @__PURE__ */ jsxs("header", { className: "header", children: [
      /* @__PURE__ */ jsxs("div", { className: "hl-container header-inner", children: [
        /* @__PURE__ */ jsx("a", { className: "hl-brand", href: "/", "aria-label": "HeyLane Business home", children: /* @__PURE__ */ jsx("img", { className: "hl-brand__wordmark", src: "/assets/brand/HeyLane-Master.svg", alt: "" }) }),
        /* @__PURE__ */ jsxs("nav", { className: "desktop-nav", "aria-label": "Primary", children: [
          /* @__PURE__ */ jsx("a", { href: "/platform", children: "Platform" }),
          /* @__PURE__ */ jsx("a", { href: "#industries", children: "Industries" }),
          /* @__PURE__ */ jsx("a", { href: "/platform/customer-inbox", children: "Customer inbox" }),
          /* @__PURE__ */ jsx("a", { href: "/about", children: "About" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "desktop-actions", children: [
          /* @__PURE__ */ jsx("a", { href: demoUrl, children: "Book a demo" }),
          loginUrl2 && /* @__PURE__ */ jsx("a", { href: loginUrl2, children: "Business login" }),
          /* @__PURE__ */ jsxs("a", { className: "hl-button hl-button--primary", href: startUrl2, children: [
            "Get started ",
            /* @__PURE__ */ jsx(Arrow, {})
          ] })
        ] }),
        /* @__PURE__ */ jsxs("button", { ref: menuButton, className: "menu-trigger", type: "button", "aria-label": menuOpen ? "Close menu" : "Open menu", "aria-expanded": menuOpen, "aria-controls": "mobile-menu", onClick: () => setMenuOpen((v) => !v), children: [
          menuOpen ? /* @__PURE__ */ jsx(X, {}) : /* @__PURE__ */ jsx(Menu, {}),
          /* @__PURE__ */ jsx("span", { children: "Menu" })
        ] })
      ] }),
      menuOpen && /* @__PURE__ */ jsx("div", { className: "menu-backdrop", onMouseDown: (e) => e.target === e.currentTarget && setMenuOpen(false), children: /* @__PURE__ */ jsxs("nav", { id: "mobile-menu", className: "mobile-menu", "aria-label": "Mobile navigation", children: [
        /* @__PURE__ */ jsx("a", { href: "/platform", children: "Platform" }),
        /* @__PURE__ */ jsx("a", { href: "#industries", onClick: () => setMenuOpen(false), children: "Industries" }),
        /* @__PURE__ */ jsx("a", { href: "/platform/customer-inbox", children: "Customer inbox" }),
        /* @__PURE__ */ jsx("a", { href: "/about", children: "About" }),
        /* @__PURE__ */ jsx("a", { href: demoUrl, children: "Book a demo" }),
        loginUrl2 && /* @__PURE__ */ jsx("a", { href: loginUrl2, children: "Business login" }),
        /* @__PURE__ */ jsxs("a", { className: "hl-button hl-button--primary", href: startUrl2, children: [
          "Get started ",
          /* @__PURE__ */ jsx(Arrow, {})
        ] })
      ] }) })
    ] }),
    /* @__PURE__ */ jsxs("main", { id: "main", children: [
      /* @__PURE__ */ jsx("section", { className: "hl-section hero", children: /* @__PURE__ */ jsxs("div", { className: "hl-container home-hero", children: [
        /* @__PURE__ */ jsxs("div", { className: "home-hero__copy", children: [
          /* @__PURE__ */ jsxs("p", { className: "home-eyebrow", children: [
            /* @__PURE__ */ jsx("span", {}),
            "Business tools and customer relationships"
          ] }),
          /* @__PURE__ */ jsx("h1", { className: "hl-h1", children: home.h1 }),
          /* @__PURE__ */ jsx("p", { className: "hl-lead", children: home.hero_body }),
          /* @__PURE__ */ jsxs("div", { className: "hl-actions", children: [
            /* @__PURE__ */ jsxs("a", { className: "hl-button hl-button--primary", href: startUrl2, children: [
              home.primary_cta.label,
              " ",
              /* @__PURE__ */ jsx(Arrow, {})
            ] }),
            /* @__PURE__ */ jsx("a", { className: "hl-button hl-button--secondary", href: demoUrl, children: home.secondary_cta.label })
          ] }),
          /* @__PURE__ */ jsxs("ul", { className: "home-hero__points", "aria-label": "HeyLane highlights", children: [
            /* @__PURE__ */ jsxs("li", { children: [
              /* @__PURE__ */ jsx(Icon, { name: "check" }),
              "One connected workspace"
            ] }),
            /* @__PURE__ */ jsxs("li", { children: [
              /* @__PURE__ */ jsx(Icon, { name: "check" }),
              "Built for local business"
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "hl-hero-art home-hero__visual", children: /* @__PURE__ */ jsx(ResponsiveIllustration, { route: "/", alt: "", priority: true, className: "hero-art" }) })
      ] }) }),
      /* @__PURE__ */ jsx("nav", { className: "quick-paths-wrap", "aria-label": "Explore core HeyLane tools", children: /* @__PURE__ */ jsxs("div", { className: "hl-container quick-paths", children: [
        /* @__PURE__ */ jsx("span", { children: "Explore HeyLane" }),
        /* @__PURE__ */ jsxs("a", { href: "/platform#billing", children: [
          /* @__PURE__ */ jsx(Icon, { name: "billing" }),
          "Billing"
        ] }),
        /* @__PURE__ */ jsxs("a", { href: "/platform#inventory", children: [
          /* @__PURE__ */ jsx(Icon, { name: "stock" }),
          "Stock"
        ] }),
        /* @__PURE__ */ jsxs("a", { href: "/platform/customer-inbox", children: [
          /* @__PURE__ */ jsx(Icon, { name: "inbox" }),
          "Customer inbox"
        ] }),
        /* @__PURE__ */ jsxs("a", { href: "/platform#loyalty", children: [
          /* @__PURE__ */ jsx(Icon, { name: "loyalty" }),
          "Loyalty"
        ] })
      ] }) }),
      /* @__PURE__ */ jsx("section", { id: "summary", className: "hl-section summary", children: /* @__PURE__ */ jsxs("div", { className: "hl-container", children: [
        /* @__PURE__ */ jsxs("div", { className: "section-heading centered", children: [
          /* @__PURE__ */ jsx("p", { className: "section-kicker", children: "One connected lane" }),
          /* @__PURE__ */ jsx("h2", { className: "hl-h2", children: summary.title }),
          /* @__PURE__ */ jsx("p", { children: summary.body })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "stats", children: summary.items.map((item) => /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("strong", { children: item.value }),
          /* @__PURE__ */ jsx("span", { children: item.label })
        ] }, item.label)) })
      ] }) }),
      /* @__PURE__ */ jsx("section", { id: "features", className: "hl-section", children: /* @__PURE__ */ jsxs("div", { className: "hl-container", children: [
        /* @__PURE__ */ jsxs("div", { className: "section-heading", children: [
          /* @__PURE__ */ jsx("p", { className: "section-kicker", children: "The HeyLane platform" }),
          /* @__PURE__ */ jsx("h2", { className: "hl-h2", children: featureSection.title }),
          /* @__PURE__ */ jsx("p", { children: featureSection.body })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "feature-grid", children: featureSection.items.map((item, index) => /* @__PURE__ */ jsxs("a", { className: "hl-card feature-card", href: item.link, children: [
          /* @__PURE__ */ jsxs("span", { className: "feature-card__number", "aria-hidden": "true", children: [
            "0",
            index + 1
          ] }),
          /* @__PURE__ */ jsx(Icon, { name: item.icon }),
          /* @__PURE__ */ jsx("h3", { children: item.title }),
          /* @__PURE__ */ jsx("p", { children: item.body }),
          /* @__PURE__ */ jsxs("span", { className: "feature-card__link", "aria-hidden": "true", children: [
            "Explore ",
            /* @__PURE__ */ jsx(Arrow, {})
          ] })
        ] }, item.id)) })
      ] }) }),
      /* @__PURE__ */ jsx("section", { id: "customer-inbox", className: "hl-section pale-section", children: /* @__PURE__ */ jsxs("div", { className: "hl-container split inbox-showcase", children: [
        /* @__PURE__ */ jsxs("div", { className: "inbox-showcase__copy", children: [
          /* @__PURE__ */ jsx("p", { className: "section-kicker", children: "Built-in customer connection" }),
          /* @__PURE__ */ jsx("h2", { className: "hl-h2", children: inboxSection.title }),
          /* @__PURE__ */ jsx("p", { className: "section-copy", children: inboxSection.body }),
          /* @__PURE__ */ jsx("ul", { className: "check-list", children: inboxSection.items.map((item) => /* @__PURE__ */ jsxs("li", { children: [
            /* @__PURE__ */ jsx(Icon, { name: "check" }),
            item
          ] }, item)) }),
          /* @__PURE__ */ jsxs("a", { className: "text-arrow", href: inboxSection.links[0].href, children: [
            inboxSection.links[0].label,
            " ",
            /* @__PURE__ */ jsx(Arrow, {})
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "inbox-showcase__preview", children: /* @__PURE__ */ jsx(ProductPreview, { route: "/", name: "messaging-pair", alt: "Illustrative customer app and HeyLane business inbox conversation" }) })
      ] }) }),
      /* @__PURE__ */ jsx("section", { id: "billing-to-loyalty", className: "hl-section", children: /* @__PURE__ */ jsxs("div", { className: "hl-container", children: [
        /* @__PURE__ */ jsxs("div", { className: "section-heading centered", children: [
          /* @__PURE__ */ jsx("p", { className: "section-kicker", children: "A connected customer journey" }),
          /* @__PURE__ */ jsx("h2", { className: "hl-h2", children: journeySection.title }),
          /* @__PURE__ */ jsx("p", { children: journeySection.body })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "journey-grid", children: journeySection.items.map((item, index) => /* @__PURE__ */ jsxs("article", { className: "journey-card", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsxs("span", { children: [
              "0",
              index + 1
            ] }),
            /* @__PURE__ */ jsx("h3", { children: item.title }),
            /* @__PURE__ */ jsx("p", { children: item.body }),
            /* @__PURE__ */ jsxs("a", { className: "text-arrow", href: item.href, children: [
              item.title,
              " ",
              /* @__PURE__ */ jsx(Arrow, {})
            ] })
          ] }),
          /* @__PURE__ */ jsx(ProductPreview, { route: "/", name: index === 0 ? "billing-compact" : "loyalty-card", alt: `Illustrative HeyLane ${item.preview} view` })
        ] }, item.title)) })
      ] }) }),
      /* @__PURE__ */ jsx("section", { id: "industries", className: "hl-section industry-section", children: /* @__PURE__ */ jsxs("div", { className: "hl-container", children: [
        /* @__PURE__ */ jsxs("div", { className: "section-heading", children: [
          /* @__PURE__ */ jsx("p", { className: "section-kicker", children: "Industry workflows" }),
          /* @__PURE__ */ jsx("h2", { className: "hl-h2", children: industrySection.title }),
          /* @__PURE__ */ jsx("p", { children: industrySection.body })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "industry-grid", children: industrySection.items.map((item) => /* @__PURE__ */ jsxs("a", { className: "industry-card", href: item.href, children: [
          /* @__PURE__ */ jsx(Icon, { name: item.icon }),
          /* @__PURE__ */ jsx("h3", { children: item.title }),
          /* @__PURE__ */ jsx(Arrow, {})
        ] }, item.href)) })
      ] }) }),
      /* @__PURE__ */ jsx("section", { id: "availability", className: "hl-section", children: /* @__PURE__ */ jsx("div", { className: "hl-container availability", children: liveCities.length ? /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h2", { className: "hl-h2", children: availabilitySection.title }),
          /* @__PURE__ */ jsx("p", { children: availabilitySection.body })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "city-list", children: liveCities.map((c) => /* @__PURE__ */ jsxs("span", { children: [
          /* @__PURE__ */ jsx(Icon, { name: "location" }),
          c.name,
          ", ",
          c.state
        ] }, `${c.name}-${c.state}`)) })
      ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h2", { className: "hl-h2", children: config.city_empty_state.heading }),
          /* @__PURE__ */ jsx("p", { children: config.city_empty_state.body })
        ] }),
        /* @__PURE__ */ jsxs("a", { className: "hl-button hl-button--secondary", href: config.city_empty_state.href, children: [
          config.city_empty_state.cta,
          " ",
          /* @__PURE__ */ jsx(Arrow, {})
        ] })
      ] }) }) }),
      /* @__PURE__ */ jsx("section", { id: "getting-started", className: "hl-section setup-section", children: /* @__PURE__ */ jsxs("div", { className: "hl-container", children: [
        /* @__PURE__ */ jsxs("div", { className: "section-heading centered", children: [
          /* @__PURE__ */ jsx("p", { className: "section-kicker", children: "Simple onboarding" }),
          /* @__PURE__ */ jsx("h2", { className: "hl-h2", children: setupSection.title }),
          /* @__PURE__ */ jsx("p", { children: setupSection.body })
        ] }),
        /* @__PURE__ */ jsx("ol", { className: "setup-grid", children: setupSection.items.map((item, index) => /* @__PURE__ */ jsxs("li", { children: [
          /* @__PURE__ */ jsxs("span", { children: [
            "0",
            index + 1
          ] }),
          /* @__PURE__ */ jsx(Icon, { name: ["branch", "settings", "customer"][index] }),
          /* @__PURE__ */ jsx("h3", { children: item.title }),
          /* @__PURE__ */ jsx("p", { children: item.body })
        ] }, item.title)) })
      ] }) }),
      /* @__PURE__ */ jsx("section", { className: "hl-section faq-section", children: /* @__PURE__ */ jsxs("div", { className: "hl-container faq-layout", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "section-kicker", children: "Clear answers" }),
          /* @__PURE__ */ jsx("h2", { className: "hl-h2", children: "Frequently asked questions" }),
          /* @__PURE__ */ jsx("p", { children: "What businesses usually want to know before getting started." })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "faq-list", children: home.faqs.map((item, i) => /* @__PURE__ */ jsxs("article", { className: "faq-item", children: [
          /* @__PURE__ */ jsx("h3", { children: /* @__PURE__ */ jsxs("button", { type: "button", "aria-expanded": activeFaq === i, "aria-controls": `answer-${i}`, onClick: () => setActiveFaq(activeFaq === i ? null : i), children: [
            item.question,
            /* @__PURE__ */ jsx(ChevronDown$1, { "aria-hidden": "true" })
          ] }) }),
          /* @__PURE__ */ jsx("div", { id: `answer-${i}`, hidden: activeFaq !== i, children: /* @__PURE__ */ jsx("p", { children: item.answer }) })
        ] }, item.question)) })
      ] }) }),
      /* @__PURE__ */ jsx("section", { id: "closing", className: "closing hl-inverse", children: /* @__PURE__ */ jsxs("div", { className: "hl-container", children: [
        /* @__PURE__ */ jsx("h2", { className: "hl-h2", children: closingSection.title }),
        /* @__PURE__ */ jsx("p", { children: closingSection.body }),
        /* @__PURE__ */ jsxs("div", { className: "hl-actions", children: [
          /* @__PURE__ */ jsxs("a", { className: "hl-button hl-button--inverse", href: startUrl2, children: [
            home.primary_cta.label,
            " ",
            /* @__PURE__ */ jsx(Arrow, {})
          ] }),
          /* @__PURE__ */ jsx("a", { className: "inverse-link", href: demoUrl, children: home.secondary_cta.label })
        ] })
      ] }) })
    ] }),
    /* @__PURE__ */ jsx("footer", { className: "footer", children: /* @__PURE__ */ jsxs("div", { className: "hl-container footer-grid", children: [
      /* @__PURE__ */ jsxs("div", { className: "footer-brand", children: [
        /* @__PURE__ */ jsx("img", { src: "/assets/brand/HeyLane-Master.svg", alt: "HeyLane" }),
        /* @__PURE__ */ jsx("p", { children: "Billing, business tools and customer connections in one shared lane." })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("strong", { children: "Explore" }),
        /* @__PURE__ */ jsx("a", { href: "/platform", children: "Platform" }),
        /* @__PURE__ */ jsx("a", { href: "#industries", children: "Industries" }),
        /* @__PURE__ */ jsx("a", { href: "/customer-app", children: "Customer app" })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("strong", { children: "Company" }),
        /* @__PURE__ */ jsx("a", { href: "/about", children: "About" }),
        /* @__PURE__ */ jsx("a", { href: demoUrl, children: "Book a demo" })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("strong", { children: "Get started" }),
        /* @__PURE__ */ jsx("a", { href: startUrl2, children: "Business setup" }),
        loginUrl2 && /* @__PURE__ */ jsx("a", { href: loginUrl2, children: "Business login" })
      ] }),
      /* @__PURE__ */ jsxs("p", { className: "footer-note", children: [
        "© ",
        (/* @__PURE__ */ new Date()).getFullYear(),
        " HeyLane. Legal links will be published after owner approval."
      ] })
    ] }) })
  ] });
}
const demo = {
  fields: [
    {
      name: "full_name",
      label: "Full name",
      type: "text",
      required: true
    },
    {
      name: "business_name",
      label: "Business name",
      type: "text",
      required: true
    },
    {
      name: "email",
      label: "Work email",
      type: "email",
      required: true
    },
    {
      name: "phone",
      label: "Phone number",
      type: "tel",
      required: false
    },
    {
      name: "business_type",
      label: "Business type",
      type: "select",
      required: true
    },
    {
      name: "city",
      label: "City",
      type: "text",
      required: true
    },
    {
      name: "locations",
      label: "Number of locations",
      type: "select",
      required: false
    },
    {
      name: "message",
      label: "What would you like to explore?",
      type: "textarea",
      required: false
    }
  ],
  business_types: [
    {
      value: "grocery-kirana",
      label: "Grocery & Kirana"
    },
    {
      value: "retail",
      label: "Retail"
    },
    {
      value: "restaurants",
      label: "Restaurants"
    },
    {
      value: "hotels",
      label: "Hotels"
    },
    {
      value: "pharmacies",
      label: "Pharmacies"
    },
    {
      value: "clinics",
      label: "Clinics"
    },
    {
      value: "other",
      label: "Other"
    }
  ],
  location_options: [
    "1",
    "2–5",
    "6–20",
    "21+"
  ],
  consent: {
    copy: "I agree to be contacted about this enquiry. See the Privacy Policy."
  },
  submit_label: "Request a demo",
  success_heading: "Thanks for your enquiry.",
  success_body: "Your request has been received. The team will use your details to discuss the next step.",
  error_copy: "We couldn’t send your enquiry. Please try again. Your entries are still here.",
  inflight_copy: "Sending…"
};
const forms = {
  demo
};
const productLabels = {
  billing: "billing",
  customers: "customer profiles",
  inbox: "business inbox",
  inventory: "inventory",
  loyalty: "loyalty",
  reports: "reports",
  batches: "batch and expiry",
  folio: "guest folio",
  housekeeping: "housekeeping",
  kitchen: "kitchen orders",
  reservations: "reservations",
  tables: "restaurant tables",
  visits: "clinic visits"
};
const iconFor = (value) => value?.icon || "check";
const startUrl = systemAppUrl(config.business_signup_url) || "/book-demo?intent=onboarding";
const loginUrl = systemAppUrl(config.business_login_url);
function OfficialIcon({ name, className = "inline-icon" }) {
  return /* @__PURE__ */ jsx("svg", { className, "aria-hidden": "true", children: /* @__PURE__ */ jsx("use", { href: `/assets/icons/sprite.svg#icon-${name}` }) });
}
function ArrowRight() {
  return /* @__PURE__ */ jsx(OfficialIcon, { name: "arrow" });
}
function ChevronDown() {
  return /* @__PURE__ */ jsx(OfficialIcon, { name: "chevron" });
}
function Header() {
  return /* @__PURE__ */ jsx("header", { className: "header", children: /* @__PURE__ */ jsxs("div", { className: "hl-container header-inner", children: [
    /* @__PURE__ */ jsxs("a", { className: "hl-brand", href: "/", "aria-label": "HeyLane Business home", children: [
      /* @__PURE__ */ jsx("img", { className: "hl-brand__large", src: "/assets/brand/HeyLane-Master.svg", alt: "" }),
      /* @__PURE__ */ jsx("img", { className: "hl-brand__small", src: "/assets/brand/HeyLane-Symbol-Small.svg", alt: "" })
    ] }),
    /* @__PURE__ */ jsxs("nav", { className: "route-nav", "aria-label": "Primary", children: [
      /* @__PURE__ */ jsx("a", { href: "/platform", children: "Platform" }),
      /* @__PURE__ */ jsx("a", { href: "/industries", children: "Industries" }),
      /* @__PURE__ */ jsx("a", { href: "/customer-app", children: "Customer app" }),
      /* @__PURE__ */ jsx("a", { href: "/about", children: "Company" }),
      /* @__PURE__ */ jsx("a", { href: "/book-demo", children: "Book a demo" }),
      loginUrl && /* @__PURE__ */ jsx("a", { href: loginUrl, children: "Business login" }),
      /* @__PURE__ */ jsx("a", { className: "hl-button hl-button--primary", href: startUrl, children: "Get started" })
    ] })
  ] }) });
}
function Footer() {
  return /* @__PURE__ */ jsx("footer", { className: "footer", children: /* @__PURE__ */ jsxs("div", { className: "hl-container footer-grid", children: [
    /* @__PURE__ */ jsxs("div", { className: "footer-brand", children: [
      /* @__PURE__ */ jsx("img", { src: "/assets/brand/HeyLane-Master.svg", alt: "HeyLane" }),
      /* @__PURE__ */ jsx("p", { children: "Billing, business tools and customer connections in one shared lane." })
    ] }),
    /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("strong", { children: "Platform" }),
      /* @__PURE__ */ jsx("a", { href: "/platform#billing", children: "Billing" }),
      /* @__PURE__ */ jsx("a", { href: "/platform#inventory", children: "Inventory" }),
      /* @__PURE__ */ jsx("a", { href: "/platform#loyalty", children: "Loyalty" }),
      /* @__PURE__ */ jsx("a", { href: "/platform/customer-inbox", children: "Customer inbox" })
    ] }),
    /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("strong", { children: "Industries" }),
      /* @__PURE__ */ jsx("a", { href: "/industries/grocery-kirana", children: "Grocery & Kirana" }),
      /* @__PURE__ */ jsx("a", { href: "/industries/retail", children: "Retail" }),
      /* @__PURE__ */ jsx("a", { href: "/industries/restaurants", children: "Restaurants" }),
      /* @__PURE__ */ jsx("a", { href: "/industries", children: "View all industries" })
    ] }),
    /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("strong", { children: "Company" }),
      /* @__PURE__ */ jsx("a", { href: "/about", children: "About" }),
      /* @__PURE__ */ jsx("a", { href: "/customer-app", children: "Customer app" }),
      /* @__PURE__ */ jsx("a", { href: "/book-demo", children: "Book a demo" })
    ] }),
    /* @__PURE__ */ jsxs("p", { className: "footer-note", children: [
      "© ",
      (/* @__PURE__ */ new Date()).getFullYear(),
      " HeyLane. Privacy and Terms will be published after owner approval."
    ] })
  ] }) });
}
function Crumbs({ page }) {
  const parts = page.path.split("/").filter(Boolean);
  let url = "";
  return /* @__PURE__ */ jsxs("nav", { className: "breadcrumbs", "aria-label": "Breadcrumb", children: [
    /* @__PURE__ */ jsx("a", { href: "/", children: "Home" }),
    parts.map((part, index) => {
      url += `/${part}`;
      const last = index === parts.length - 1;
      const label = last ? page.h1 : part.replaceAll("-", " ");
      return /* @__PURE__ */ jsxs(React.Fragment, { children: [
        /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: "/" }),
        last ? /* @__PURE__ */ jsx("span", { "aria-current": "page", children: label }) : /* @__PURE__ */ jsx("a", { href: url, children: label })
      ] }, url);
    })
  ] });
}
function DemoForm() {
  const spec = forms.demo;
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");
  const [intent, setIntent] = useState("");
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("intent");
    if (["city-interest", "onboarding"].includes(value)) setIntent(value);
  }, []);
  const update = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  async function submit(e) {
    e.preventDefault();
    const next = {};
    spec.fields.filter((f) => f.required).forEach((f) => {
      if (!values[f.name]?.trim()) next[f.name] = `${f.label} is required.`;
    });
    if (values.email && !/^\S+@\S+\.\S+$/.test(values.email)) next.email = "Enter a valid email address.";
    const limits = { full_name: 100, business_name: 140, email: 254, phone: 40, city: 100, message: 2e3 };
    Object.entries(limits).forEach(([name, max]) => {
      if (values[name]?.length > max) next[name] = `${spec.fields.find((field) => field.name === name)?.label || name} must be ${max} characters or fewer.`;
    });
    if (values.business_type && !spec.business_types.some((type) => type.value === values.business_type)) next.business_type = "Select a valid business type.";
    if (values.locations && !spec.location_options.includes(values.locations)) next.locations = "Select a valid number of locations.";
    if (!values.consent) next.consent = "You must agree to be contacted about this enquiry.";
    setErrors(next);
    if (Object.keys(next).length || true) return;
  }
  if (status === "success") return /* @__PURE__ */ jsxs("div", { className: "form-status", role: "status", children: [
    /* @__PURE__ */ jsx("h2", { children: spec.success_heading }),
    /* @__PURE__ */ jsx("p", { children: spec.success_body })
  ] });
  return /* @__PURE__ */ jsxs("form", { className: "demo-form", onSubmit: submit, noValidate: true, children: [
    /* @__PURE__ */ jsx("input", { type: "hidden", name: "intent", value: "" }),
    spec.fields.map((field) => /* @__PURE__ */ jsxs("div", { className: "hl-field", children: [
      /* @__PURE__ */ jsxs("label", { htmlFor: field.name, children: [
        field.label,
        field.required ? " *" : " (optional)"
      ] }),
      field.type === "select" ? /* @__PURE__ */ jsxs("select", { id: field.name, name: field.name, value: values[field.name] || "", onChange: update, "aria-invalid": !!errors[field.name], children: [
        /* @__PURE__ */ jsx("option", { value: "", children: "Select an option" }),
        (field.name === "business_type" ? spec.business_types : spec.location_options.map((value) => ({ value, label: value }))).map((option) => /* @__PURE__ */ jsx("option", { value: option.value, children: option.label }, option.value))
      ] }) : field.type === "textarea" ? /* @__PURE__ */ jsx("textarea", { id: field.name, name: field.name, rows: "5", value: values[field.name] || "", onChange: update }) : /* @__PURE__ */ jsx("input", { id: field.name, name: field.name, type: field.type, value: values[field.name] || "", onChange: update, "aria-invalid": !!errors[field.name] }),
      errors[field.name] && /* @__PURE__ */ jsx("span", { className: "hl-error", role: "alert", children: errors[field.name] })
    ] }, field.name)),
    /* @__PURE__ */ jsxs("div", { className: "consent", children: [
      /* @__PURE__ */ jsx("input", { id: "consent", name: "consent", type: "checkbox", checked: !!values.consent, onChange: update }),
      /* @__PURE__ */ jsx("label", { htmlFor: "consent", children: spec.consent.copy })
    ] }),
    errors.consent && /* @__PURE__ */ jsx("p", { className: "hl-error", role: "alert", children: errors.consent }),
    /* @__PURE__ */ jsx("p", { className: "integration-notice", role: "status", children: "Demo requests are not accepting submissions yet. The product team must connect and verify the enquiry endpoint and approved Privacy Policy before launch." }),
    status === "error" && /* @__PURE__ */ jsx("p", { className: "hl-error", role: "alert", children: spec.error_copy }),
    /* @__PURE__ */ jsx("button", { className: "hl-button hl-button--primary", disabled: true, children: status === "sending" ? spec.inflight_copy : spec.submit_label })
  ] });
}
function RenderItem({ item, route }) {
  if (typeof item === "string") return /* @__PURE__ */ jsxs("li", { children: [
    /* @__PURE__ */ jsx("img", { className: "hl-icon", src: "/assets/icons/check.svg", alt: "" }),
    item
  ] });
  return /* @__PURE__ */ jsxs("article", { className: "content-card", children: [
    /* @__PURE__ */ jsx("img", { className: "hl-icon", src: `/assets/icons/${iconFor(item)}.svg`, alt: "" }),
    /* @__PURE__ */ jsx("h3", { children: item.title || item.label }),
    item.body && /* @__PURE__ */ jsx("p", { children: item.body }),
    item.href && /* @__PURE__ */ jsxs("a", { href: item.href, children: [
      "Explore ",
      /* @__PURE__ */ jsx(ArrowRight, {})
    ] })
  ] });
}
function MarketingPage({ page }) {
  const [faq, setFaq] = useState(null);
  assetsForRoute(page.path);
  return /* @__PURE__ */ jsxs("div", { className: "page", children: [
    /* @__PURE__ */ jsx("a", { className: "skip-link", href: "#main", children: "Skip to main content" }),
    /* @__PURE__ */ jsx(Header, {}),
    /* @__PURE__ */ jsxs("main", { id: "main", children: [
      /* @__PURE__ */ jsx("section", { className: "route-hero hl-section", children: /* @__PURE__ */ jsxs("div", { className: "hl-container", children: [
        /* @__PURE__ */ jsx(Crumbs, { page }),
        /* @__PURE__ */ jsxs("div", { className: "hl-hero", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h1", { className: "hl-h1", children: page.h1 }),
            /* @__PURE__ */ jsx("p", { className: "hl-lead", children: page.hero_body }),
            /* @__PURE__ */ jsxs("div", { className: "hl-actions", children: [
              /* @__PURE__ */ jsxs("a", { className: "hl-button hl-button--primary", href: page.primary_cta.href === "/get-started" ? startUrl : page.primary_cta.href, children: [
                page.primary_cta.label,
                /* @__PURE__ */ jsx(ArrowRight, {})
              ] }),
              page.secondary_cta && /* @__PURE__ */ jsx("a", { className: "hl-button hl-button--secondary", href: page.secondary_cta.href, children: page.secondary_cta.label })
            ] })
          ] }),
          /* @__PURE__ */ jsx(ResponsiveIllustration, { route: page.path, alt: "", priority: true })
        ] })
      ] }) }),
      page.sections.map((section2, index) => /* @__PURE__ */ jsx("section", { id: section2.id, className: `hl-section route-section ${index % 2 ? "tinted" : ""}`, children: /* @__PURE__ */ jsxs("div", { className: "hl-container section-route-grid", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h2", { className: "hl-h2", children: section2.title }),
          /* @__PURE__ */ jsx("p", { className: "section-copy", children: section2.body }),
          section2.links?.map((link) => /* @__PURE__ */ jsxs("a", { className: "text-arrow", href: link.href, children: [
            link.label,
            /* @__PURE__ */ jsx(ArrowRight, {})
          ] }, link.href))
        ] }),
        page.id === "book-demo" && section2.id === "demo-form" ? /* @__PURE__ */ jsx(DemoForm, {}) : section2.preview ? /* @__PURE__ */ jsx(ProductPreview, { route: page.path, name: section2.preview, alt: `Synthetic sample of the HeyLane ${productLabels[section2.preview]} interface` }) : section2.items?.length ? /* @__PURE__ */ jsx("div", { className: "route-items", children: section2.items.map((item, i) => /* @__PURE__ */ jsx(RenderItem, { item, route: page.path }, typeof item === "string" ? item : item.title || i)) }) : null
      ] }) }, section2.id)),
      page.faqs?.length > 0 && /* @__PURE__ */ jsx("section", { className: "hl-section", children: /* @__PURE__ */ jsxs("div", { className: "hl-container faq-layout", children: [
        /* @__PURE__ */ jsx("h2", { className: "hl-h2", children: "Frequently asked questions" }),
        /* @__PURE__ */ jsx("div", { className: "faq-list", children: page.faqs.map((item, i) => /* @__PURE__ */ jsxs("article", { className: "faq-item", children: [
          /* @__PURE__ */ jsx("h3", { children: /* @__PURE__ */ jsxs("button", { type: "button", "aria-expanded": faq === i, onClick: () => setFaq(faq === i ? null : i), children: [
            item.question,
            /* @__PURE__ */ jsx(ChevronDown, {})
          ] }) }),
          /* @__PURE__ */ jsx("div", { hidden: faq !== i, children: /* @__PURE__ */ jsx("p", { children: item.answer }) })
        ] }, item.question)) })
      ] }) })
    ] }),
    /* @__PURE__ */ jsx(Footer, {})
  ] });
}
function App({ initialPath }) {
  const path = (initialPath || window.location.pathname).replace(/\/$/, "") || "/";
  if (path === "/") return /* @__PURE__ */ jsx(LandingPage, {});
  const page = content.pages.find((item) => item.path === path);
  if (page) return /* @__PURE__ */ jsx(MarketingPage, { page });
  return /* @__PURE__ */ jsxs("main", { className: "not-found", children: [
    /* @__PURE__ */ jsx("img", { src: "/assets/brand/HeyLane-Master.svg", alt: "HeyLane" }),
    /* @__PURE__ */ jsx("h1", { children: "That page is not on this lane." }),
    /* @__PURE__ */ jsx("p", { children: "Return to the homepage to explore HeyLane for your business." }),
    /* @__PURE__ */ jsx("a", { className: "hl-button hl-button--primary", href: "/", children: "Return home" })
  ] });
}
function render(path = "/") {
  return renderToString(
    /* @__PURE__ */ jsx(React.StrictMode, { children: /* @__PURE__ */ jsx(App, { initialPath: path }) })
  );
}
export {
  render
};
