// Usage: npm run seed            -> creates the admin account from .env
//        npm run seed:demo       -> also creates a demo recruiter, candidate and sample jobs
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Job = require('../models/Job');

const demo = process.argv.includes('--demo');

const upsertUser = async (data) => {
  const existing = await User.findOne({ email: data.email });
  if (existing) { console.log(`exists: ${data.email}`); return existing; }
  console.log(`created: ${data.email} (${data.role})`);
  return User.create(data);
};

(async () => {
  await connectDB();
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env');
  await upsertUser({ name: process.env.ADMIN_NAME || 'Admin', email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD, role: 'admin' });

  if (demo) {
    const pw = process.env.DEMO_PASSWORD;
    if (!pw) throw new Error('Set DEMO_PASSWORD in .env to seed demo users');
    const recruiter = await upsertUser({ name: 'Demo Recruiter', email: 'recruiter@hirehub.demo', password: pw, role: 'recruiter', profile: { company: 'Northwind Labs' } });
    await upsertUser({ name: 'Demo Candidate', email: 'candidate@hirehub.demo', password: pw, role: 'candidate', profile: { skills: ['react', 'node.js'], headline: 'Final-year CS student' } });
    if (!(await Job.countDocuments({ recruiterId: recruiter._id }))) {
      const base = { recruiterId: recruiter._id, company: 'Northwind Labs' };
      await Job.insertMany([
        { ...base, title: 'MERN Stack Developer Intern', location: 'Hyderabad', employmentType: 'Internship', experienceLevel: 'Entry', requiredSkills: ['react', 'node.js', 'mongodb', 'express'], salary: { min: 15000, max: 25000, currency: 'INR' }, description: 'Work with our product team to build and ship features across the React frontend and Express API. You will write tests, review code and learn production practices.' },
        { ...base, title: 'Backend Engineer', location: 'Bengaluru', employmentType: 'Full-time', experienceLevel: 'Mid', requiredSkills: ['node.js', 'mongodb', 'docker', 'aws'], salary: { min: 1200000, max: 1800000, currency: 'INR' }, description: 'Design and own REST services that power our hiring analytics. Strong grasp of database modelling, authentication and observability is expected.' },
        { ...base, title: 'Frontend Developer', location: 'Remote', employmentType: 'Contract', experienceLevel: 'Mid', requiredSkills: ['react', 'typescript', 'css'], salary: { min: 600000, max: 900000, currency: 'INR' }, description: 'Build accessible, responsive interfaces for our recruiter dashboard. You will collaborate with designers and write reusable component libraries.' },
      ]);
      console.log('created: 3 demo jobs');
    }
  }
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
