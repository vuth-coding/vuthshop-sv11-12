import {Injectable} from '@angular/core';
import {Product, CartItem} from '../models/products.model';
import {BehaviorSubject} from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CartSer {
  private cartKey = 'cart_items';
  private cartItems: CartItem[] = [];

  private cartSubject = new BehaviorSubject<CartItem[]>([]);
  cart$ = this.cartSubject.asObservable();

  constructor() {
    const stored = localStorage.getItem(this.cartKey);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as CartItem[];
        // defensive: ensure structure
        this.cartItems = Array.isArray(parsed) ? parsed.map(i => ({
          product: i.product,
          quantity: typeof i.quantity === 'number' && i.quantity > 0 ? i.quantity : 1
        })) : [];
      } catch (err) {
        console.warn('Failed to parse stored cart, resetting.', err);
        this.cartItems = [];
      }
    }
    // emit initial state
    this.cartSubject.next(this.cartItems);
  }

  /**
   * Add product to cart. If product exists, increase by quantity.
   * @param product Product to add
   * @param quantity optional quantity to add (default 1)
   */
  addToCart(product: Product, quantity = 1): void {
    if (!product) return;
    const id = String((product as any).id);
    const idx = this.cartItems.findIndex(item => String((item.product as any).id) === id);

    if (idx > -1) {
      // ensure numeric quantity and >= 1
      const add = Number.isFinite(quantity) ? Math.max(1, Math.floor(quantity)) : 1;
      this.cartItems[idx].quantity = (this.cartItems[idx].quantity || 0) + add;
    } else {
      this.cartItems.push({ product, quantity: Math.max(1, Math.floor(quantity)) });
    }

    this.updateLocalStorage();
  }

  /**
   * Set exact quantity for a product. If quantity <= 0, the item is removed.
   * @param productId product id (number or string)
   * @param quantity new quantity
   */
  setQuantity(productId: number | string, quantity: number): void {
    const id = String(productId);
    const idx = this.cartItems.findIndex(item => String((item.product as any).id) === id);
    if (idx === -1) return;

    const q = Math.floor(Number(quantity) || 0);
    if (q <= 0) {
      this.cartItems.splice(idx, 1);
    } else {
      this.cartItems[idx].quantity = q;
    }
    this.updateLocalStorage();
  }

  /**
   * Remove item by product id.
   * @param productId product id (number or string)
   */
  removeFromCart(productId: number | string): void {
    const id = String(productId);
    this.cartItems = this.cartItems.filter(item => String((item.product as any).id) !== id);
    this.updateLocalStorage();
  }

  clearCart(): void {
    this.cartItems = [];
    this.updateLocalStorage();
  }

  /**
   * Get the cart as a shallow copy (to avoid external mutation).
   */
  getCart(): CartItem[] {
    return this.cartItems.map(i => ({ product: i.product, quantity: i.quantity }));
  }

  private updateLocalStorage(): void {
    try {
      localStorage.setItem(this.cartKey, JSON.stringify(this.cartItems));
    } catch (err) {
      console.warn('Could not write cart to localStorage', err);
    }
    this.cartSubject.next(this.getCart());
  }
}
