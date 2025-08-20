import { Component } from '@angular/core';
import {ProductCard} from '../product-list/product-card/product-card';
import {ProductSer} from '../service/product-ser';
import {CartSer} from '../service/cart-ser';
import {Product} from '../models/products.model';
import {CommonModule} from '@angular/common';

@Component({
  selector: 'app-home',
  imports: [CommonModule, ProductCard],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home {
  products: Product[] = [];
  loading = true;

  categories = [
    { name: 'Clothing', image: 'https://via.placeholder.com/200' },
    { name: 'Shoes', image: 'https://via.placeholder.com/200' },
    { name: 'Accessories', image: 'https://via.placeholder.com/200' }
  ];

  constructor(private productService: ProductSer, private cartService: CartSer) {}

  ngOnInit() {
    this.productService.getProducts().subscribe({
      next: (data) => {
        this.products = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error fetching products:', err);
        this.loading = false;
      }
    });
  }

  addToCart(product: Product) {
    this.cartService.addToCart(product, 1);
  }

  trackById(index: number, item: Product) {
    return item.id;
  }
}
