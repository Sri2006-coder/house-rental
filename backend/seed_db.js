const pool = require('./db');

async function seed() {
  try {
    // 1. Check for an owner user
    let [owners] = await pool.query(`SELECT id FROM users WHERE role = 'owner' LIMIT 1`);
    let ownerId;
    
    if (owners.length === 0) {
      // Create a dummy owner
      const [result] = await pool.query(
        `INSERT INTO users (full_name, email, password, role, phone) VALUES ('Demo Owner', 'owner@demo.com', 'dummy_hash', 'owner', '555-0100')`
      );
      ownerId = result.insertId;
      console.log('Created dummy owner with ID:', ownerId);
    } else {
      ownerId = owners[0].id;
      console.log('Using existing owner ID:', ownerId);
    }

    // 2. Insert Mock Properties
    const properties = [
      {
        name: "Skyline Luxury Penthouse",
        location: "1204 Pine Street, Apt 3B, Seattle, WA 98101",
        rent: "3200",
        deposit: "3200",
        bedrooms: 3,
        bathrooms: 2,
        area_sqft: 1800,
        furnishing: "Furnished",
        parking: "2 Cars",
        pet_friendly: true,
        property_type: "Apartment",
        description: "Stunning penthouse with panoramic city views, modern amenities, and wrap-around balcony.",
        images: ["https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1600607687920-4e2a09be15c7?auto=format&fit=crop&w=800&q=80"],
        amenities: ["Wi-Fi High-Speed", "Private Parking", "Swimming Pool", "Fitness Center / Gym"]
      },
      {
        name: "Cozy Suburb Townhouse",
        location: "405 Maple Lane, Bellevue, WA 98004",
        rent: "2400",
        deposit: "1200",
        bedrooms: 2,
        bathrooms: 1,
        area_sqft: 1100,
        furnishing: "Unfurnished",
        parking: "1 Car",
        pet_friendly: true,
        property_type: "Townhouse",
        description: "Quiet neighborhood with great schools. Includes a small backyard perfect for a dog.",
        images: ["https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80"],
        amenities: ["Private Parking", "Pet Friendly", "In-unit Washer/Dryer"]
      },
      {
        name: "Downtown Studio Loft",
        location: "88 1st Ave, Seattle, WA 98104",
        rent: "1850",
        deposit: "1000",
        bedrooms: 1,
        bathrooms: 1,
        area_sqft: 750,
        furnishing: "Semi-Furnished",
        parking: "None",
        pet_friendly: false,
        property_type: "Studio Loft",
        description: "Exposed brick, high ceilings, and walking distance to the tech district.",
        images: ["https://images.unsplash.com/photo-1536376072261-38c75010e6c9?auto=format&fit=crop&w=800&q=80"],
        amenities: ["Wi-Fi High-Speed", "Air Conditioning", "24/7 Security Gate"]
      }
    ];

    for (const prop of properties) {
      // Insert property
      const [insertRes] = await pool.query(
        `INSERT INTO properties 
          (owner_id, name, location, rent, description, status, listing_status, is_verified, deposit, bedrooms, bathrooms, area_sqft, furnishing, parking, pet_friendly, property_type)
         VALUES 
          (?, ?, ?, ?, ?, 'Published', 'Active', true, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [ownerId, prop.name, prop.location, prop.rent, prop.description, prop.deposit, prop.bedrooms, prop.bathrooms, prop.area_sqft, prop.furnishing, prop.parking, prop.pet_friendly, prop.property_type]
      );
      
      const propId = insertRes.insertId;

      // Insert images
      for (let i = 0; i < prop.images.length; i++) {
        await pool.query(
          `INSERT INTO property_images (property_id, image_url, is_primary) VALUES (?, ?, ?)`,
          [propId, prop.images[i], i === 0]
        );
      }

      // Insert amenities
      for (const amenity of prop.amenities) {
        await pool.query(
          `INSERT INTO property_amenities (property_id, amenity_name) VALUES (?, ?)`,
          [propId, amenity]
        );
      }
      console.log(`Inserted property: ${prop.name} (ID: ${propId})`);
    }

    console.log("Database seeded successfully with dummy properties!");
  } catch (error) {
    console.error("Error seeding database:", error);
  } finally {
    process.exit();
  }
}

seed();
