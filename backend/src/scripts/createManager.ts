import mongoose from 'mongoose';
import User from '../models/user/User';
import { hashPassword } from '../utils/bcrypt';
import { connectDB } from '../config/database';

async function createManager() {
    await connectDB();

    const email = process.argv[2] || 'manager@audiobook.com';
    const password = process.argv[3] || 'Manager123!';
    const name = process.argv[4] || 'Manager User';

    try {
        // Check if user exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            console.log('User already exists, updating role...');
            existingUser.role = 'manager';
            await existingUser.save();
            console.log('User role updated to manager');
        } else {
            const hashedPassword = await hashPassword(password);
            const manager = await User.create({
                name,
                email,
                password: hashedPassword,
                role: 'manager',
                isActive: true
            });
            console.log('Manager created successfully:', {
                id: manager._id,
                name: manager.name,
                email: manager.email,
                role: manager.role
            });
        }
    } catch (error) {
        console.error('Error creating manager:', error);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
}

createManager();