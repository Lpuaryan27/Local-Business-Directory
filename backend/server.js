const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const DATA_FILE = path.join(__dirname, 'data', 'businesses.json');

// Helper to read data
function readData() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      // If it doesn't exist, create it with empty array
      fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
      fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2));
      return [];
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (error) {
    console.error('Error reading database file:', error);
    return [];
  }
}

// Helper to write data
function writeData(data) {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error('Error writing to database file:', error);
    return false;
  }
}

// GET all businesses (with filtering)
app.get('/api/businesses', (req, res) => {
  let businesses = readData();
  const { search, category, rating, priceLevel, sort } = req.query;

  // Search filter (name, description, category, address)
  if (search) {
    const query = search.toLowerCase();
    businesses = businesses.filter(b => 
      b.name.toLowerCase().includes(query) ||
      b.description.toLowerCase().includes(query) ||
      b.category.toLowerCase().includes(query) ||
      b.address.toLowerCase().includes(query)
    );
  }

  // Category filter
  if (category && category !== 'All') {
    businesses = businesses.filter(b => b.category.toLowerCase() === category.toLowerCase());
  }

  // Rating filter
  if (rating) {
    const minRating = parseFloat(rating);
    if (!isNaN(minRating)) {
      businesses = businesses.filter(b => b.rating >= minRating);
    }
  }

  // Price level filter
  if (priceLevel) {
    businesses = businesses.filter(b => b.priceLevel === priceLevel);
  }

  // Sort logic
  if (sort) {
    if (sort === 'rating') {
      businesses.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sort === 'reviews') {
      businesses.sort((a, b) => (b.reviews ? b.reviews.length : 0) - (a.reviews ? a.reviews.length : 0));
    } else if (sort === 'name') {
      businesses.sort((a, b) => a.name.localeCompare(b.name));
    }
  }

  res.json(businesses);
});

// GET single business detail
app.get('/api/businesses/:id', (req, res) => {
  const businesses = readData();
  const business = businesses.find(b => b.id === req.params.id);
  if (!business) {
    return res.status(404).json({ message: 'Business not found' });
  }
  res.json(business);
});

// GET list of categories with counts
app.get('/api/categories', (req, res) => {
  const businesses = readData();
  const categoriesMap = {};

  businesses.forEach(b => {
    if (b.category) {
      categoriesMap[b.category] = (categoriesMap[b.category] || 0) + 1;
    }
  });

  const categories = Object.keys(categoriesMap).map(name => ({
    name,
    count: categoriesMap[name]
  }));

  // Add a total count category
  categories.unshift({ name: 'All', count: businesses.length });

  res.json(categories);
});

// POST register a new business
app.post('/api/businesses', (req, res) => {
  const { name, category, description, address, phone, website, email, image, priceLevel, hours, coordinates } = req.body;

  if (!name || !category || !address) {
    return res.status(400).json({ message: 'Name, category, and address are required' });
  }

  const businesses = readData();
  const newBusiness = {
    id: 'b_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
    name,
    category,
    description: description || '',
    address,
    phone: phone || '',
    website: website || '',
    email: email || '',
    image: image || 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80',
    rating: 0,
    priceLevel: priceLevel || '$$',
    hours: hours || {
      "Monday": "9:00 AM - 5:00 PM",
      "Tuesday": "9:00 AM - 5:00 PM",
      "Wednesday": "9:00 AM - 5:00 PM",
      "Thursday": "9:00 AM - 5:00 PM",
      "Friday": "9:00 AM - 5:00 PM",
      "Saturday": "Closed",
      "Sunday": "Closed"
    },
    featured: false,
    coordinates: coordinates || { lat: 40.7128, lng: -74.006 }, // default mock coords
    reviews: []
  };

  businesses.push(newBusiness);
  if (writeData(businesses)) {
    res.status(201).json(newBusiness);
  } else {
    res.status(500).json({ message: 'Failed to save business listing' });
  }
});

// POST add a review to a business
app.post('/api/businesses/:id/reviews', (req, res) => {
  const { author, rating, title, comment } = req.body;
  const ratingVal = parseFloat(rating);

  if (!author || isNaN(ratingVal) || ratingVal < 1 || ratingVal > 5) {
    return res.status(400).json({ message: 'Author name and a valid rating (1-5) are required' });
  }

  const businesses = readData();
  const index = businesses.findIndex(b => b.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ message: 'Business not found' });
  }

  const business = businesses[index];
  const newReview = {
    id: 'r_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
    author,
    rating: ratingVal,
    title: title || '',
    comment: comment || '',
    date: new Date().toISOString().split('T')[0]
  };

  if (!business.reviews) {
    business.reviews = [];
  }
  
  business.reviews.push(newReview);

  // Recalculate average rating
  const total = business.reviews.reduce((acc, rev) => acc + rev.rating, 0);
  business.rating = parseFloat((total / business.reviews.length).toFixed(1));

  businesses[index] = business;

  if (writeData(businesses)) {
    res.status(201).json({ review: newReview, updatedRating: business.rating, reviewsCount: business.reviews.length });
  } else {
    res.status(500).json({ message: 'Failed to save review' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
