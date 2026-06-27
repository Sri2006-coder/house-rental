-- Step 1: Alter existing properties table
ALTER TABLE properties 
ADD COLUMN deposit VARCHAR(50) DEFAULT '0',
ADD COLUMN bedrooms INT DEFAULT 1,
ADD COLUMN bathrooms INT DEFAULT 1,
ADD COLUMN area_sqft INT DEFAULT 500,
ADD COLUMN furnishing VARCHAR(50) DEFAULT 'Unfurnished',
ADD COLUMN parking VARCHAR(50) DEFAULT 'None',
ADD COLUMN pet_friendly BOOLEAN DEFAULT FALSE,
ADD COLUMN property_type VARCHAR(50) DEFAULT 'Apartment',
ADD COLUMN is_verified BOOLEAN DEFAULT FALSE;

-- Step 2: Create property_amenities table
CREATE TABLE IF NOT EXISTS property_amenities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    property_id INT NOT NULL,
    amenity_name VARCHAR(100) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
    UNIQUE KEY unique_property_amenity (property_id, amenity_name)
);

-- Step 3: Create wishlist table
CREATE TABLE IF NOT EXISTS wishlist (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    property_id INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_wishlist (user_id, property_id)
);

-- Step 4: Create visit_requests table (User requests for visits)
CREATE TABLE IF NOT EXISTS visit_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    property_id INT NOT NULL,
    user_id INT NOT NULL,
    owner_id INT NOT NULL,
    visit_date DATE NOT NULL,
    visit_time TIME NOT NULL,
    status ENUM('Pending', 'Approved', 'Rejected', 'Completed', 'Cancelled') DEFAULT 'Pending',
    message TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);
