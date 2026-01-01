-- Migration: Add color column to students table
-- Run this in Cloudflare D1 database

ALTER TABLE students ADD COLUMN color TEXT DEFAULT '#3B82F6';


