import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {HttpClientModule} from '@angular/common/http';
import {CartSer} from '../../service/cart-ser';
import {Product} from '../../models/products.model';
import {CommonModule, CurrencyPipe} from '@angular/common';
import {ProductSer} from '../../service/product-ser';
import {ToKHRPipe} from '../../custom-pipe/to-khr-pipe';

@Component({
  selector: 'app-product-detail',
  imports: [
    CurrencyPipe,
    HttpClientModule,
    CommonModule,
    ToKHRPipe,
    RouterLink
  ],
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.css'
})
export class ProductDetail implements OnInit {
  product!: Product;
  quantity = 1;
  loading = true;

  constructor(
    private route: ActivatedRoute,
    private productService: ProductSer,
    private cartService: CartSer
  ) {}

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.productService.getProductById(id).subscribe({
        next: (data) => {
          this.product = data;
          this.loading = false;
        },
        error: (err) => {
          console.error('Error loading product', err);
          this.loading = false;
        }
      });
    } else {
      this.loading = false;
    }
  }

  increaseQuantity() {
    this.quantity++;
  }

  decreaseQuantity() {
    this.quantity = Math.max(1, this.quantity - 1);
  }

  addToCart() {
    if (!this.product) return;
    this.cartService.addToCart(this.product, this.quantity);
    // optional: show a toast/notification here
  }

  totalPrice() {
    return (this.product?.price || 0) * this.quantity;
  }

  addToWishlist() {
    // placeholder for wishlist logic
    console.log('wishlist:', this.product?.id);
  }

  onImageError(event: Event) {
    const img = event.target as HTMLImageElement;
    img.src = 'assets/images/placeholder.png';
  }
}
