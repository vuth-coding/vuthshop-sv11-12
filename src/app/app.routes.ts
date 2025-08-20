import { Routes } from '@angular/router';
import {ProductList} from './product-list/product-list';
import {Cart} from './cart/cart';
import {Checkout} from './checkout/checkout';
import {ProductDetail} from './product-list/product-detail/product-detail';
import {Contact} from './contact/contact';
import {Home} from './home/home';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    component: Home
  },
  {
    path: 'products',
    component: ProductList
  },
  {
    path: 'cart',
    component: Cart
  },
  {
    path: 'checkout',
    component: Checkout
  },
  {
    path: 'product/:id', // <-- new route
    component: ProductDetail
  },
  {
    path: 'contact',
    component: Contact
  }
];
