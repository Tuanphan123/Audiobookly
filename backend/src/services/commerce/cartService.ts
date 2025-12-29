import Cart from '../../models/commerce/Cart';
import CartItem from '../../models/commerce/CartItem';
import Audiobook from '../../models/content/Audiobook';
import AccessRight from '../../models/content/AccessRight';
import ConversionFunnel from '../../models/analytics/ConversionFunnel';

export const getCart = async (userId: string) => {
  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = await Cart.create({ userId });
  }

  const cartItems = await CartItem.find({ cartId: cart._id })
    .populate({
      path: 'audiobookId',
      select: 'title author price coverImage isFree genre duration language rating'
    })
    .lean();

  const itemsWithSubtotal = cartItems
    .filter((item: any) => item.audiobookId) // Lọc item có audiobook
    .map((item: any) => {
      const audiobook = item.audiobookId;
      const subtotal = audiobook.price * item.quantity;

      return {
        _id: item._id,
        audiobookId: audiobook._id,
        title: audiobook.title,
        author: audiobook.author,
        price: audiobook.price,
        coverImage: audiobook.coverImage,
        isFree: audiobook.isFree,
        genre: audiobook.genre,
        duration: audiobook.duration,
        language: audiobook.language,
        rating: audiobook.rating,
        quantity: item.quantity,
        subtotal
      };
    });

  const totalItems = itemsWithSubtotal.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = itemsWithSubtotal.reduce((sum, item) => sum + item.subtotal, 0);

  return {
    cart,
    items: itemsWithSubtotal,
    summary: {
      totalItems,
      subtotal,
      itemCount: itemsWithSubtotal.length
    }
  };
};

// src/services/commerce/cartService.ts

export const addToCart = async (userId: string, audiobookId: string, sessionId?: string, quantity: number = 1) => {
  if (quantity < 1) {
    throw new Error('Quantity must be at least 1');
  }
  if (quantity > 10) {
    throw new Error('Maximum quantity is 10');
  }

  const audiobook = await Audiobook.findById(audiobookId);
  if (!audiobook) {
    throw new Error('Audiobook not found');
  }

  // ✅ THÊM: Kiểm tra author không thể mua audiobook của chính mình
  if (audiobook.uploadedBy && audiobook.uploadedBy.toString() === userId) {
    throw new Error('You cannot purchase your own audiobook. You already have full access to it.');
  }

  if (audiobook.isFree) {
    throw new Error('Cannot add free audiobook to cart');
  }

  const hasAccess = await AccessRight.findOne({ userId, audiobookId });
  if (hasAccess) {
    throw new Error('You already own this audiobook');
  }

  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = await Cart.create({ userId });
  }

  const existingItem = await CartItem.findOne({ cartId: cart._id, audiobookId });

  if (existingItem) {
    const newQuantity = existingItem.quantity + quantity;
    if (newQuantity > 10) {
      throw new Error('Maximum quantity is 10');
    }
    existingItem.quantity = newQuantity;
    await existingItem.save();

    const populatedItem = await CartItem.findById(existingItem._id)
      .populate({
        path: 'audiobookId',
        select: 'title author price coverImage isFree genre duration language rating'
      })
      .lean();

    if (!populatedItem || !populatedItem.audiobookId) {
      throw new Error('Failed to populate cart item');
    }

    const audiobookData = populatedItem.audiobookId as any;

    return {
      _id: populatedItem._id,
      quantity: populatedItem.quantity,
      audiobook: audiobookData,
      subtotal: audiobookData.price * populatedItem.quantity
    };
  }

  const cartItem = await CartItem.create({
    cartId: cart._id,
    audiobookId,
    quantity
  });

  if (sessionId) {
    await ConversionFunnel.create({
      userId,
      sessionId,
      audiobookId,
      step: 'add_to_cart'
    }).catch(err => console.error('Conversion tracking error:', err));
  }

  const populatedItem = await CartItem.findById(cartItem._id)
    .populate({
      path: 'audiobookId',
      select: 'title author price coverImage isFree genre duration language rating'
    })
    .lean();

  if (!populatedItem || !populatedItem.audiobookId) {
    throw new Error('Failed to populate cart item');
  }

  const audiobookData = populatedItem.audiobookId as any;

  return {
    _id: populatedItem._id,
    quantity: populatedItem.quantity,
    audiobook: audiobookData,
    subtotal: audiobookData.price * populatedItem.quantity
  };
};

export const updateCartItem = async (userId: string, cartItemId: string, quantity: number) => {
  if (quantity < 1) {
    throw new Error('Quantity must be at least 1');
  }
  if (quantity > 10) {
    throw new Error('Maximum quantity is 10');
  }

  const cart = await Cart.findOne({ userId });
  if (!cart) {
    throw new Error('Cart not found');
  }

  const cartItem = await CartItem.findOne({ _id: cartItemId, cartId: cart._id });
  if (!cartItem) {
    throw new Error('Cart item not found');
  }

  cartItem.quantity = quantity;
  await cartItem.save();

  const populatedItem = await CartItem.findById(cartItem._id)
    .populate({
      path: 'audiobookId',
      select: 'title author price coverImage isFree genre duration language rating'
    })
    .lean();

  if (!populatedItem || !populatedItem.audiobookId) {
    throw new Error('Failed to populate cart item');
  }

  const audiobookData = populatedItem.audiobookId as any;

  return {
    _id: populatedItem._id,
    quantity: populatedItem.quantity,
    audiobook: audiobookData,
    subtotal: audiobookData.price * populatedItem.quantity
  };
};

export const removeFromCart = async (userId: string, cartItemId: string) => {
  const cart = await Cart.findOne({ userId });
  if (!cart) {
    throw new Error('Cart not found');
  }

  const cartItem = await CartItem.findOneAndDelete({ _id: cartItemId, cartId: cart._id });
  if (!cartItem) {
    throw new Error('Cart item not found');
  }

  return { message: 'Item removed from cart' };
};

export const clearCart = async (userId: string) => {
  const cart = await Cart.findOne({ userId });
  if (!cart) {
    throw new Error('Cart not found');
  }

  await CartItem.deleteMany({ cartId: cart._id });
  return { message: 'Cart cleared' };
};

export const getCartSummary = async (userId: string) => {
  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = await Cart.create({ userId });
  }

  const cartItems = await CartItem.find({ cartId: cart._id })
    .populate({
      path: 'audiobookId',
      select: 'price'
    })
    .lean();

  const validItems = cartItems.filter((item: any) => item.audiobookId);

  const totalItems = validItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = validItems.reduce((sum, item: any) => {
    return sum + (item.audiobookId.price * item.quantity);
  }, 0);

  return {
    totalItems,
    subtotal,
    itemCount: validItems.length
  };
};