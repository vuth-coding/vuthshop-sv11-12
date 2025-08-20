import { Component } from '@angular/core';
import {CommonModule} from '@angular/common';
import {CartSer} from '../service/cart-ser';
import {CartItem} from '../models/products.model';
import {Router, RouterLink} from '@angular/router';
import {Subscription} from 'rxjs';

@Component({
  selector: 'app-cart',
  imports: [CommonModule, RouterLink],
  templateUrl: './cart.html',
  styleUrl: './cart.css'
})
export class Cart {
  cartItems: CartItem[] = [];
  selected = new Set<string>(); // store product ids (string) of selected items
  selectAll = true;

  private sub?: Subscription;

  constructor(private cartService: CartSer, private router: Router) {}

  ngOnInit() {
    this.sub = this.cartService.cart$.subscribe(items => {
      this.cartItems = items || [];

      // default selection: select all existing items (preserves selection for existing ids)
      const currentIds = new Set(this.cartItems.map(i => String(i.product.id)));
      // remove any selected ids that no longer exist
      for (const id of Array.from(this.selected)) {
        if (!currentIds.has(id)) this.selected.delete(id);
      }
      // if nothing selected (fresh load) or selectAll flag true -> select all
      if (this.selected.size === 0 || this.selectAll) {
        this.selected = new Set(this.cartItems.map(i => String(i.product.id)));
        this.selectAll = this.cartItems.length > 0;
      } else {
        // keep existing selection
      }
    });
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }

  toggleSelectAll() {
    if (this.selectAll) {
      this.selected.clear();
      this.selectAll = false;
    } else {
      this.cartItems.forEach(i => this.selected.add(String(i.product.id)));
      this.selectAll = true;
    }
  }

  toggleSelect(itemId: number | string) {
    const id = String(itemId);
    if (this.selected.has(id)) {
      this.selected.delete(id);
    } else {
      this.selected.add(id);
    }

    // update selectAll flag
    this.selectAll = this.cartItems.length > 0 && this.selected.size === this.cartItems.length;
  }

  increaseQuantity(productId: number | string) {
    const item = this.cartItems.find(i => String(i.product.id) === String(productId));
    if (!item) return;
    const newQty = (item.quantity || 0) + 1;
    this.cartService.setQuantity(productId, newQty);
  }

  decreaseQuantity(productId: number | string) {
    const item = this.cartItems.find(i => String(i.product.id) === String(productId));
    if (!item) return;

    const newQty = Math.max(0, (item.quantity || 0) - 1);
    // if newQty === 0, service will remove the item
    this.cartService.setQuantity(productId, newQty);
  }

  removeItem(id: number | string) {
    this.cartService.removeFromCart(id);
    this.selected.delete(String(id));
  }

  clearCart() {
    this.cartService.clearCart();
    this.selected.clear();
    this.selectAll = false;
  }

  getTotal() {
    return this.cartItems.reduce((sum, item) => sum + (item.product.price * (item.quantity || 0)), 0);
  }

  getSelectedTotal() {
    return this.cartItems
      .filter(i => this.selected.has(String(i.product.id)))
      .reduce((sum, item) => sum + (item.product.price * (item.quantity || 0)), 0);
  }

  selectedCount() {
    return this.selected.size;
  }

  checkoutSelected() {
    const selectedItems = this.cartItems.filter(i => this.selected.has(String(i.product.id)));
    if (selectedItems.length === 0) {
      // optionally show a message/toast
      alert('Please select at least one item to checkout.');
      return;
    }

    // send only product ids (lightweight). We will rehydrate on Checkout.
    const selectedIds = selectedItems.map(i => String(i.product.id));
    this.router.navigate(['/checkout'], { state: { selectedIds } });
  }

  trackById(index: number, item: CartItem) {
    return String(item.product.id);
  }

  protected readonly String = String;
}
