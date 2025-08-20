import {Component, NgModule, OnInit} from '@angular/core';
import {CartSer} from '../service/cart-ser';
import {CommonModule, CurrencyPipe} from '@angular/common';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {Subscription} from 'rxjs';
import {Router} from '@angular/router';
import {CartItem} from '../models/products.model';

@Component({
  selector: 'app-checkout',
  imports: [
    CurrencyPipe,
    CommonModule,
    ReactiveFormsModule
  ],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css'
})
export class Checkout implements OnInit {
  cartItems: CartItem[] = [];
  selected = new Set<string>();      // currently selected product ids
  selectAll = true;
  processing = false;

  shippingForm: FormGroup;
  private sub?: Subscription;

  // initial selection from navigation state (if user clicked "Checkout selected")
  private initialSelectedIds?: string[];

  constructor(
    private cartService: CartSer,
    private fb: FormBuilder,
    private router: Router
  ) {
    this.shippingForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.minLength(6)]],
      address: ['', [Validators.required, Validators.minLength(6)]],
      city: ['', Validators.required],
      zip: ['']
    });

    // read navigation state to get selectedIds when coming from Cart.checkoutSelected()
    const nav = (this.router as any).getCurrentNavigation?.();
    const navState = nav?.extras?.state ?? (history && history.state ? history.state : {});
    if (navState?.selectedIds && Array.isArray(navState.selectedIds)) {
      this.initialSelectedIds = navState.selectedIds.map((s: any) => String(s));
    } else if (navState?.items && Array.isArray(navState.items)) {
      // support passing full items as fallback
      this.initialSelectedIds = navState.items.map((it: any) => String(it.product?.id ?? it.productId ?? it.id));
    }
  }

  ngOnInit() {
    this.sub = this.cartService.cart$.subscribe(items => {
      this.cartItems = items || [];

      // Clean stale selections
      const currentIds = new Set(this.cartItems.map(i => String(i.product.id)));
      for (const id of Array.from(this.selected)) {
        if (!currentIds.has(id)) this.selected.delete(id);
      }

      // If initialSelectedIds supplied (from Cart) - intersect with current cart items
      if (this.initialSelectedIds && this.initialSelectedIds.length > 0) {
        const intersection = this.initialSelectedIds.filter(id => currentIds.has(id));
        if (intersection.length > 0) {
          this.selected = new Set(intersection);
        } else {
          // fallback: select all if nothing matched
          this.selected = new Set(this.cartItems.map(i => String(i.product.id)));
        }
        this.selectAll = this.selected.size === this.cartItems.length && this.cartItems.length > 0;
        this.initialSelectedIds = undefined; // only apply once
        return;
      }

      // Default behavior: if nothing selected, select all
      if (this.selected.size === 0 && this.cartItems.length > 0) {
        this.cartItems.forEach(i => this.selected.add(String(i.product.id)));
        this.selectAll = true;
      } else {
        this.selectAll = this.cartItems.length > 0 && this.selected.size === this.cartItems.length;
      }
    });
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }

  // ---------- Selection ----------
  toggleSelectAll() {
    if (this.selectAll) {
      this.selected.clear();
      this.selectAll = false;
    } else {
      this.cartItems.forEach(i => this.selected.add(String(i.product.id)));
      this.selectAll = true;
    }
  }

  toggleSelect(productId: number | string) {
    const id = String(productId);
    if (this.selected.has(id)) this.selected.delete(id);
    else this.selected.add(id);
    this.selectAll = this.cartItems.length > 0 && this.selected.size === this.cartItems.length;
  }

  selectedCount(): number {
    return this.selected.size;
  }

  // ---------- Quantity (persist via CartSer) ----------
  increaseQuantity(productId: number | string) {
    const item = this.cartItems.find(i => String(i.product.id) === String(productId));
    if (!item) return;
    const newQty = (item.quantity || 0) + 1;

    // prefer setQuantity if available on service
    // @ts-ignore
    if (typeof this.cartService.setQuantity === 'function') {
      // @ts-ignore
      this.cartService.setQuantity(productId, newQty);
    } else {
      // fallback: remove & re-add (older CartSer)
      this.cartService.removeFromCart(productId);
      this.cartService.addToCart(item.product, newQty);
    }
  }

  decreaseQuantity(productId: number | string) {
    const item = this.cartItems.find(i => String(i.product.id) === String(productId));
    if (!item) return;
    const newQty = Math.max(0, (item.quantity || 0) - 1);
    // @ts-ignore
    if (typeof this.cartService.setQuantity === 'function') {
      // @ts-ignore
      this.cartService.setQuantity(productId, newQty);
    } else {
      if (newQty <= 0) this.cartService.removeFromCart(productId);
      else {
        this.cartService.removeFromCart(productId);
        this.cartService.addToCart(item.product, newQty);
      }
    }
  }

  removeItem(productId: number | string) {
    this.cartService.removeFromCart(productId);
    this.selected.delete(String(productId));
  }

  // ---------- Totals ----------
  getTotal(): number {
    return this.cartItems.reduce((sum, i) => sum + (i.product.price * (i.quantity || 0)), 0);
  }

  getSelectedTotal(): number {
    return this.cartItems
      .filter(i => this.selected.has(String(i.product.id)))
      .reduce((sum, i) => sum + (i.product.price * (i.quantity || 0)), 0);
  }

  trackById(index: number, item: CartItem) {
    return String(item.product.id);
  }

  // ---------- Place order ----------
  async placeOrder() {
    const selectedItems = this.cartItems.filter(i => this.selected.has(String(i.product.id)));
    if (selectedItems.length === 0) {
      alert('Please select at least one item to checkout.');
      return;
    }

    if (this.shippingForm.invalid) {
      this.shippingForm.markAllAsTouched();
      alert('Please fill the shipping form correctly.');
      return;
    }

    const order = {
      customer: this.shippingForm.value,
      items: selectedItems.map(i => ({ productId: i.product.id, qty: i.quantity, price: i.product.price })),
      total: this.getSelectedTotal(),
      createdAt: new Date().toISOString()
    };

    try {
      this.processing = true;
      // TODO: replace with real API call: await this.api.createOrder(order)
      await new Promise(res => setTimeout(res, 600));

      // Only remove selected items from cart
      selectedItems.forEach(i => this.cartService.removeFromCart(i.product.id));

      // clear selection and form optionally
      this.selected.clear();
      this.selectAll = false;
      this.shippingForm.reset();

      // navigate to confirmation page with order details
      this.router.navigate(['/order-confirmation'], { state: { order } });
    } catch (err) {
      console.error('placeOrder error', err);
      alert('Failed to place order. Please try again.');
    } finally {
      this.processing = false;
    }
  }

  protected readonly String = String;
}
