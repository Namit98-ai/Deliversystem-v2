# DeliverNP - Delivery Management System v2

A modern, role-based delivery management platform built with React, Vite, and Supabase. Designed for efficient order tracking, staff management, and delivery operations with support for multiple user roles.

## 🎯 Features

- **Role-Based Access Control**: Super Admin, Admin, Trackon Courier, and Delivery Boy roles with granular permissions
- **Order Management**: Create, assign, and track delivery orders with real-time status updates
- **Staff Management**: Add and manage staff members with role-based permissions
- **Excel Import**: Bulk import orders from Excel files with automatic party matching
- **Real-Time Dashboard**: View key metrics and delivery statistics
- **Party Management**: Maintain a master list of delivery parties/customers
- **Delivery Tracking**: Delivery boys can view and update their assigned deliveries
- **Reports**: Generate system-wide reports and analytics
- **Super Admin Control Panel**: Full system management and user administration

## 📋 User Roles & Permissions

| Role | Dashboard | Orders | My Deliveries | Parties | Staff | Reports | Excel Import | Super Admin |
|------|-----------|--------|---------------|---------|-------|---------|--------------|-------------|
| Super Admin | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Admin | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ |
| Trackon Courier | ✅ | ✅ (Assign) | ❌ | ❌ | ✅ (View) | ❌ | ❌ | ❌ |
| Delivery Boy | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

## 🚀 Quick Start

### Prerequisites

- Node.js 16+ and pnpm (or npm/yarn)
- Supabase account with a project
- Git

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Namit98-ai/Deliversystem-v2.git
   cd Deliversystem-v2
   ```

2. **Install dependencies**:
   ```bash
   pnpm install
   ```

3. **Set up environment variables**:
   Create a `.env.local` file in the root directory:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```

   Get these values from your Supabase project settings (Settings → API).

4. **Set up Supabase database**:
   - Go to your Supabase project dashboard
   - Navigate to SQL Editor
   - Create a new query and paste the contents of `supabase-schema.sql`
   - Execute the query to create all tables, policies, and triggers

5. **Start the development server**:
   ```bash
   pnpm dev
   ```

   The application will be available at `http://localhost:5173`

## 🔐 Authentication & Setup

### Initial Super Admin Setup

1. Create your first user account via Supabase Auth:
   - Go to Supabase Dashboard → Authentication → Users
   - Click "Add user" and create an account with email and password
   - Note the user ID

2. Manually set the role in Supabase:
   - Go to SQL Editor
   - Run this query:
     ```sql
     UPDATE public.profiles SET role = 'super_admin' WHERE id = 'USER_ID_HERE';
     ```

3. Login with your credentials

### Creating Other Users

Once logged in as Super Admin or Admin:

1. Navigate to **Staff Management**
2. Click **+ Add Staff**
3. Fill in the form:
   - Full Name
   - Email (must be unique)
   - Phone
   - Password (minimum 6 characters)
   - Zone/Area
   - Role (based on your permissions)
4. Click **Add Staff**

The new user can then login with their email and password.

## 📊 Database Schema

### Tables

- **profiles**: User accounts with roles and zone information
- **orders**: Delivery orders with status tracking
- **parties**: Customer/party master list
- **excel_imports**: Import history and logs

### Key Features

- **Automatic Tracking Numbers**: Generated as `DEL-YYMMDD-XXXX` format
- **Automatic Timestamps**: Status change dates tracked automatically
- **Row Level Security (RLS)**: All tables have RLS policies for data protection
- **Automatic Profile Creation**: New auth users automatically get a delivery_boy profile

## 🎨 UI Components

The application uses a modern dark theme with:
- Responsive grid layouts
- Role-based navigation
- Real-time status indicators
- Color-coded role badges
- Intuitive data tables

## 📱 Pages Overview

### Dashboard
- Role-specific metrics and statistics
- Recent orders and deliveries
- Quick action buttons

### Orders
- View all orders with filtering and search
- Create new orders (Admin/Super Admin only)
- Assign orders to delivery boys (Trackon/Super Admin)
- Track order status

### My Deliveries
- View orders assigned to current delivery boy
- Update delivery status
- View customer details and delivery notes

### Parties
- Manage customer/party master list
- Add new parties
- Edit party information

### Staff Management
- View all staff members
- Add new staff with role assignment
- Change staff roles (Super Admin only)
- Delete staff members

### Excel Import
- Bulk import orders from Excel files
- Automatic party matching
- Preview before import
- Download import template

### Reports
- System-wide analytics
- Order statistics
- Revenue tracking
- Delivery performance metrics

### Super Admin Panel
- System overview with key metrics
- User management and role assignment
- Import history logs
- Full system control

## 🔧 Configuration

### Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_SUPABASE_URL` | Supabase project URL | `https://abc123.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Supabase anonymous key | `eyJhbGc...` |

### Pricing Configuration

Default pricing is set to **Rs 26 per KG**. To change:
- Edit `ExcelImport.jsx` line 87
- Edit `SuperAdmin.jsx` line 39
- Update `supabase-schema.sql` line 98

## 🚢 Deployment

### Vercel Deployment

1. **Push to GitHub**:
   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

2. **Connect to Vercel**:
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repository
   - Click "Continue"

3. **Set Environment Variables**:
   - In Vercel project settings, go to "Environment Variables"
   - Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
   - Click "Save"

4. **Deploy**:
   - Click "Deploy"
   - Wait for build to complete
   - Your app will be live at `https://your-project.vercel.app`

### Supabase Security

Ensure your Supabase project is properly configured:

1. **Enable Row Level Security (RLS)**: Already configured in schema
2. **Set CORS**: Add your Vercel domain to Supabase CORS settings
3. **Restrict API Key**: Use the anon key (read-only where possible)

## 🐛 Troubleshooting

### Login Issues
- Verify Supabase credentials are correct in `.env.local`
- Check that the user exists in Supabase Auth
- Ensure the user has a profile entry in the `profiles` table

### Staff Creation Fails
- Check that the email is unique
- Verify password is at least 6 characters
- Ensure you have admin or super admin role

### Orders Not Showing
- Verify RLS policies are enabled in Supabase
- Check that your user has the correct role
- Ensure orders are created with your user ID

### Build Errors
- Clear `node_modules` and reinstall: `rm -rf node_modules && pnpm install`
- Clear Vite cache: `rm -rf .vite`
- Check Node.js version: `node --version` (should be 16+)

## 📝 Excel Import Template

Download the template from the Excel Import page or create manually:

| Party Name | Address | Total PC | CTN | KG | Items | Notes | Send Date |
|-----------|---------|----------|-----|----|----|-------|-----------|
| Ram Traders | Biratnagar-5 | 10 | 2 | 15.5 | Garments | Handle with care | 2026-05-27 |

**Required columns**: Party Name, Address, Total PC, CTN, KG  
**Optional columns**: Items, Notes, Send Date

## 🔄 Workflow Example

1. **Admin creates orders** via Orders page or Excel import
2. **Trackon Courier assigns** orders to delivery boys
3. **Delivery Boy views** assigned orders in "My Deliveries"
4. **Delivery Boy updates** status as they progress
5. **Admin/Super Admin** tracks progress via Dashboard and Reports
6. **Super Admin** manages staff and system settings

## 📞 Support

For issues or feature requests, please open an issue on GitHub.

## 📄 License

This project is proprietary and confidential.

## 🙏 Acknowledgments

Built with:
- [React](https://react.dev) - UI framework
- [Vite](https://vitejs.dev) - Build tool
- [Supabase](https://supabase.com) - Backend & Database
- [XLSX](https://sheetjs.com) - Excel processing

---

**Version**: 2.0.0  
**Last Updated**: May 27, 2026  
**Maintainer**: Namit98-ai
