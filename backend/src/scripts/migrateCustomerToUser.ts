// File: backend/scripts/migrateCustomerToUser.js

const mongoose = require('mongoose');
const User = require('../models/user/User');

const migrateCustomerToUser = async () => {
    try {
        await mongoose.connect('YOUR_MONGODB_URI');

        console.log('🔍 Finding users with role "customer"...');
        const customersCount = await User.countDocuments({ role: 'customer' });
        console.log(`📊 Found ${customersCount} customers to migrate`);

        if (customersCount === 0) {
            console.log('✅ No customers to migrate');
            return;
        }

        // Update all customer → user
        const result = await User.updateMany(
            { role: 'customer' },
            { $set: { role: 'user' } }
        );

        console.log(`✅ Migration completed!`);
        console.log(`   - Modified: ${result.modifiedCount} documents`);

        // Verify
        const remainingCustomers = await User.countDocuments({ role: 'customer' });
        console.log(`📊 Remaining customers: ${remainingCustomers}`);

        const totalUsers = await User.countDocuments({ role: 'user' });
        console.log(`📊 Total users now: ${totalUsers}`);

    } catch (error) {
        console.error('❌ Migration failed:', error);
    } finally {
        await mongoose.disconnect();
        console.log('👋 Disconnected from database');
    }
};

migrateCustomerToUser();