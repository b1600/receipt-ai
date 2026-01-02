-- Create categories table migration
-- This migration creates the categories table for storing user-defined receipt categories

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  color VARCHAR(7), -- Hex color code (e.g., #FF5733)
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  -- Ensure category names are unique per user
  UNIQUE(user_id, name)
);

-- Create index for efficient lookups by user
CREATE INDEX IF NOT EXISTS idx_categories_user_id ON categories(user_id);

-- Create trigger to automatically update updated_at timestamp
CREATE TRIGGER update_categories_updated_at
  BEFORE UPDATE ON categories
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

