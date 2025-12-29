import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Define interfaces
interface IOrderItem {
  audiobookId: mongoose.Types.ObjectId;
  price: number;
  quantity?: number;
}

interface IOrder {
  _id: mongoose.Types.ObjectId;
  status: string;
  paymentStatus: string;
  items: IOrderItem[];
}

interface IAudiobook {
  _id: mongoose.Types.ObjectId;
  title: string;
  totalListens: number;
  revenue: number;
}

async function fixAudiobookStats() {
  try {
    console.log('🚀 Starting Audiobook Stats Fix...\n');
    console.log('='.repeat(70));

    // Connect to database
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/audiobook-platform';
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');
    console.log('='.repeat(70) + '\n');

    // Get collections
    const audiobooksCollection = mongoose.connection.collection('audiobooks');
    const ordersCollection = mongoose.connection.collection('orders');

    // ==========================================
    // STEP 1: ADD REVENUE FIELD
    // ==========================================
    console.log('📋 STEP 1: Adding revenue field to audiobooks...');
    
    const audiobooksWithoutRevenue = await audiobooksCollection.countDocuments({
      revenue: { $exists: false }
    });

    console.log(`   Found ${audiobooksWithoutRevenue} audiobooks without revenue field`);

    if (audiobooksWithoutRevenue > 0) {
      const addRevenueResult = await audiobooksCollection.updateMany(
        { revenue: { $exists: false } },
        { $set: { revenue: 0 } }
      );
      console.log(`   ✅ Added revenue field to ${addRevenueResult.modifiedCount} audiobooks`);
    } else {
      console.log('   ✅ All audiobooks already have revenue field');
    }

    // Ensure totalListens exists
    const audiobooksWithoutListens = await audiobooksCollection.countDocuments({
      totalListens: { $exists: false }
    });

    if (audiobooksWithoutListens > 0) {
      const addListensResult = await audiobooksCollection.updateMany(
        { totalListens: { $exists: false } },
        { $set: { totalListens: 0 } }
      );
      console.log(`   ✅ Added totalListens field to ${addListensResult.modifiedCount} audiobooks`);
    }

    console.log('\n' + '='.repeat(70) + '\n');

    // ==========================================
    // STEP 2: RESET ALL STATS TO 0
    // ==========================================
    console.log('📋 STEP 2: Resetting all stats to 0...');
    
    const resetResult = await audiobooksCollection.updateMany(
      {},
      { 
        $set: { 
          totalListens: 0, 
          revenue: 0 
        } 
      }
    );
    console.log(`   ✅ Reset stats for ${resetResult.modifiedCount} audiobooks`);
    console.log('\n' + '='.repeat(70) + '\n');

    // ==========================================
    // STEP 3: FETCH ALL COMPLETED ORDERS
    // ==========================================
    console.log('📋 STEP 3: Fetching completed orders...');
    
    const completedOrders = await ordersCollection.find({ 
      status: 'completed',
      paymentStatus: 'paid'
    }).toArray() as unknown as IOrder[];

    console.log(`   📦 Found ${completedOrders.length} completed orders`);

    if (completedOrders.length === 0) {
      console.log('\n⚠️  No completed orders found. Stats remain at 0.');
      console.log('   This is normal if no one has purchased anything yet.');
      await mongoose.disconnect();
      process.exit(0);
    }

    console.log('\n' + '='.repeat(70) + '\n');

    // ==========================================
    // STEP 4: CALCULATE STATS FROM ORDERS
    // ==========================================
    console.log('📋 STEP 4: Calculating stats from orders...');
    
    const statsMap = new Map<string, { listens: number; revenue: number }>();

    for (const order of completedOrders) {
      if (!order.items || order.items.length === 0) {
        continue;
      }

      for (const item of order.items) {
        if (!item.audiobookId) {
          continue;
        }

        const audiobookId = item.audiobookId.toString();
        
        if (!statsMap.has(audiobookId)) {
          statsMap.set(audiobookId, { 
            listens: 0, 
            revenue: 0 
          });
        }

        const stats = statsMap.get(audiobookId)!;
        stats.listens += 1;  // 1 order item = 1 listen
        stats.revenue += item.price || 0;
      }
    }

    console.log(`   📊 Calculated stats for ${statsMap.size} unique audiobooks\n`);

    // ==========================================
    // STEP 5: UPDATE DATABASE
    // ==========================================
    console.log('📋 STEP 5: Updating database...\n');
    
    let updatedCount = 0;
    let notFoundCount = 0;
    const updateSummary: Array<{
      title: string;
      listens: number;
      revenue: number;
    }> = [];

    for (const [audiobookId, stats] of statsMap) {
      try {
        const result = await audiobooksCollection.findOneAndUpdate(
          { _id: new mongoose.Types.ObjectId(audiobookId) },
          {
            $set: {
              totalListens: stats.listens,
              revenue: stats.revenue
            }
          },
          { returnDocument: 'after' }
        ) as unknown as IAudiobook | null;

        if (result) {
          updatedCount++;
          updateSummary.push({
            title: result.title,
            listens: stats.listens,
            revenue: stats.revenue
          });
          console.log(`   ✅ ${result.title}`);
          console.log(`      └─ Listens: ${stats.listens} | Revenue: ${stats.revenue.toLocaleString('vi-VN')} VND`);
        } else {
          notFoundCount++;
          console.log(`   ❌ Audiobook not found: ${audiobookId}`);
        }
      } catch (error: any) {
        console.error(`   ❌ Error updating ${audiobookId}:`, error.message);
      }
    }

    console.log('\n' + '='.repeat(70) + '\n');

    // ==========================================
    // STEP 6: DISPLAY SUMMARY
    // ==========================================
    console.log('📊 SUMMARY REPORT');
    console.log('='.repeat(70));

    const totalListens = Array.from(statsMap.values()).reduce((sum, s) => sum + s.listens, 0);
    const totalRevenue = Array.from(statsMap.values()).reduce((sum, s) => sum + s.revenue, 0);

    console.log(`Total Completed Orders:    ${completedOrders.length}`);
    console.log(`Audiobooks Updated:        ${updatedCount}`);
    console.log(`Audiobooks Not Found:      ${notFoundCount}`);
    console.log(`Total Listens (All):       ${totalListens.toLocaleString()}`);
    console.log(`Total Revenue (All):       ${totalRevenue.toLocaleString('vi-VN')} VND`);

    // Top 10 audiobooks
    if (updateSummary.length > 0) {
      console.log('\n' + '='.repeat(70));
      console.log('📈 TOP AUDIOBOOKS BY REVENUE');
      console.log('='.repeat(70) + '\n');
      
      const topByRevenue = updateSummary
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);
      
      topByRevenue.forEach((book, index) => {
        console.log(`${(index + 1).toString().padStart(2, '0')}. ${book.title}`);
        console.log(`    Listens: ${book.listens.toLocaleString().padStart(10)} | Revenue: ${book.revenue.toLocaleString('vi-VN').padStart(20)} VND\n`);
      });
    }

    console.log('='.repeat(70));
    console.log('✅ MIGRATION & RECALCULATION COMPLETED SUCCESSFULLY!');
    console.log('='.repeat(70));

    await mongoose.disconnect();
    console.log('\n👋 Disconnected from MongoDB');
    process.exit(0);

  } catch (error: any) {
    console.error('\n❌ FATAL ERROR:', error);
    console.error('Stack:', error.stack);
    
    try {
      await mongoose.disconnect();
    } catch (disconnectError) {
      // Ignore disconnect errors
    }
    
    process.exit(1);
  }
}

// Run script
console.log('\n');
console.log('╔═══════════════════════════════════════════════════════════════════╗');
console.log('║     AUDIOBOOK STATS FIX - MIGRATION & RECALCULATION TOOL         ║');
console.log('╚═══════════════════════════════════════════════════════════════════╝');
console.log('\n');

fixAudiobookStats();