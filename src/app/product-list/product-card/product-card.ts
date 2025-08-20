import {Component, Input} from '@angular/core';
import {CurrencyPipe} from '@angular/common';
import {ToKHRPipe} from '../../custom-pipe/to-khr-pipe';
import {Product} from '../../models/products.model';
import {CartSer} from '../../service/cart-ser';
import {Router} from '@angular/router';
import {Subscription} from 'rxjs';

@Component({
  selector: 'app-product-card',
  imports: [
    CurrencyPipe,
    ToKHRPipe,
  ],
  templateUrl: './product-card.html',
  styleUrl: './product-card.css'
})
export class ProductCard {
  @Input() product!: Product;

  inCart = false;
  private sub?: Subscription;

  constructor(private cartService: CartSer, private router: Router) {}

  ngOnInit() {
    // update "inCart" state reactively
    this.sub = this.cartService.cart$.subscribe(items => {
      this.inCart = items.some(i => String(i.product.id) === String(this.product?.id));
    });
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }

  addProductToCart(event?: MouseEvent) {
    // stop the card click from firing if called from button
    event?.stopPropagation();
    // use quantity 1 — CartSer.addToCart signature expects (product, quantity)
    this.cartService.addToCart(this.product, 1);
  }

  goToDetail() {
    // navigate to the product detail route (adjust path if your route differs)
    this.router.navigate(['/product', this.product.id]);
  }

  onImageError(ev: Event) {
    const img = ev.target as HTMLImageElement;
    img.src = 'assets/images/placeholder.png'; // provide a local placeholder
  }
}
