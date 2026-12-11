import React, { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  collection,
  onSnapshot,
  addDoc,
  deleteDoc,
  updateDoc,
  doc,
  serverTimestamp,
  query,
  orderBy
} from 'firebase/firestore';
import {
  Lock,
  LogOut,
  Package,
  ShoppingBag,
  Plus,
  Trash2,
  CheckCircle,
  Clock,
  LayoutDashboard
} from 'lucide-react';

interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  imageUrl: string;
  description?: string;
}

interface Order {
  id: string;
  customerName: string;
  phone: string;
  address?: string;
  total: number;
  status: string;
  items?: any[];
  createdAt?: any;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<'dashboard' | 'products' | 'orders'>('dashboard');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  // حقول إضافة منتج جديد
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCategory, setNewCategory] = useState('عام');
  const [newImage, setNewImage] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoadingAuth(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;

    const unsubProducts = onSnapshot(collection(db, 'products'), (snap) => {
      setProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Product)));
    });

    const ordersQuery = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Order)));
      },
      () => {
        // احتياطي في حال عدم وجود حقل createdAt في بعض الطلبات
        onSnapshot(collection(db, 'orders'), (snap) => {
          setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Order)));
        });
      }
    );

    return () => {
      unsubProducts();
      unsubOrders();
    };
  }, [user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err: any) {
      setAuthError('بيانات الدخول غير صحيحة أو لم يتم تفعيل Email/Password في Firebase.');
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newPrice) return;
    setSavingProduct(true);
    try {
      await addDoc(collection(db, 'products'), {
        name: newName,
        price: Number(newPrice),
        category: newCategory,
        imageUrl: newImage || 'https://placehold.co/400x400/551465/D4AF37?text=Rawaj+Store',
        description: newDesc,
        createdAt: serverTimestamp()
      });
      setNewName('');
      setNewPrice('');
      setNewImage('');
      setNewDesc('');
    } catch (err) {
      alert('تعذر حفظ المنتج، تأكد من صلاحيات firestore.rules');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;
    await deleteDoc(doc(db, 'products', id));
  };

  const handleUpdateOrderStatus = async (id: string, status: string) => {
    await updateDoc(doc(db, 'orders', id), { status });
  };
  if (loadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#551465] text-white">
        <p className="text-lg font-bold">جاري التحقق من الجلسة...</p>
      </div>
    );
  }

  // شاشة تسجيل الدخول المستقلة للإدارة فقط
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#3b0b47] via-[#551465] to-[#2a0633] p-4">
        <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-8 border-t-4 border-[#D4AF37]">
          <div className="flex flex-col items-center mb-6">
            <div className="w-16 h-16 rounded-full bg-[#551465]/10 flex items-center justify-center text-[#551465] mb-3">
              <Lock className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-extrabold text-[#551465]">إدارة متجر رواج</h1>
            <p className="text-sm text-gray-500 mt-1">لوحة التحكم المستقلة للمدير</p>
          </div>

          {authError && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl mb-4">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">البريد الإلكتروني</label>
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="saad@rawajye.com"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:border-[#551465] focus:outline-none text-left"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">كلمة المرور</label>
              <input
                type="password"
                required
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:border-[#551465] focus:outline-none text-left"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#551465] hover:bg-[#430f50] text-white font-bold shadow-lg transition cursor-pointer"
            >
              دخول لوحة الإدارة
            </button>
          </form>
        </div>
      </div>
    );
  }

  const totalSales = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const pendingOrders = orders.filter((o) => o.status === 'pending' || !o.status).length;

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* الشريط العلوي */}
      <header className="bg-[#551465] text-white shadow-md px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 rounded-full bg-[#D4AF37]"></span>
          <h1 className="text-xl font-extrabold">لوحة تحكم متجر رواج</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-purple-200 hidden sm:inline">{user.email}</span>
          <button
            onClick={() => signOut(auth)}
            className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg text-sm transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>خروج</span>
          </button>
        </div>
      </header>

      {/* شريط التنقل */}
      <nav className="bg-white border-b px-6 flex gap-6 overflow-x-auto">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={py-3.5 font-bold text-sm flex items-center gap-2 border-b-2 transition cursor-pointer ${
            activeTab === 'dashboard'
              ? 'border-[#551465] text-[#551465]'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>الإحصائيات</span>
        </button>

        <button
          onClick={() => setActiveTab('products')}
          className={py-3.5 font-bold text-sm flex items-center gap-2 border-b-2 transition cursor-pointer ${
            activeTab === 'products'
              ? 'border-[#551465] text-[#551465]'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }}
        >
          <Package className="w-4 h-4" />
          <span>المنتجات ({products.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={py-3.5 font-bold text-sm flex items-center gap-2 border-b-2 transition cursor-pointer ${
            activeTab === 'orders'
              ? 'border-[#551465] text-[#551465]'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>الطلبات ({orders.length})</span>
        </button>
      </nav>

      {/* المحتوى الرئيسي */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-6">
        {activeTab === 'dashboard' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500 font-semibold">إجمالي المنتجات</p>
              <p className="text-3xl font-extrabold text-[#551465] mt-2">{products.length}</p>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500 font-semibold">الطلبات قيد الانتظار</p>
              <p className="text-3xl font-extrabold text-amber-600 mt-2">{pendingOrders}</p>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500 font-semibold">إجمالي قيمة الطلبات</p>
              <p className="text-3xl font-extrabold text-emerald-600 mt-2">
                {totalSales.toLocaleString()}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'products' && (
          <div className="space-y-8">
            {/* نموذج إضافة منتج */}
            <form
              onSubmit={handleAddProduct}
              className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4"
            >
              <h2 className="text-lg font-extrabold text-[#551465] flex items-center gap-2">
                <Plus className="w-5 h-5" />
                <span>إضافة منتج جديد للمتجر</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  placeholder="اسم المنتج"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="px-4 py-2.5 rounded-xl border border-gray-300 focus:border-[#551465] focus:outline-none"
                />
                <input
                  type="number"
                  required
                  placeholder="السعر"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="px-4 py-2.5 rounded-xl border border-gray-300 focus:border-[#551465] focus:outline-none"
                />
                <input
                  type="text"
                 placeholder="القسم (مثال: إلكترونيات، عطور)"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="px-4 py-2.5 rounded-xl border border-gray-300 focus:border-[#551465] focus:outline-none"
                />
                <input
                  type="url"
                  dir="ltr"
                  placeholder="رابط صورة المنتج (https://...)"
                  value={newImage}
                  onChange={(e) => setNewImage(e.target.value)}
                  className="px-4 py-2.5 rounded-xl border border-gray-300 focus:border-[#551465] focus:outline-none text-left"
                />
              </div>
              <textarea
                placeholder="وصف مختصر للمنتج..."
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                rows={2}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:border-[#551465] focus:outline-none"
              />
              <button
                type="submit"
                disabled={savingProduct}
                className="px-6 py-2.5 rounded-xl bg-[#551465] hover:bg-[#430f50] text-white font-bold transition cursor-pointer"
              >
                {savingProduct ? 'جاري الحفظ...' : 'نشر المنتج في المتجر'}
              </button>
            </form>

            {/* قائمة المنتجات */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-16 h-16 rounded-xl object-cover bg-gray-100"
                    />
                    <div>
                      <h3 className="font-bold text-gray-900">{p.name}</h3>
                      <p className="text-sm font-extrabold text-[#551465]">{p.price}</p>
                      <span className="text-xs text-gray-400">{p.category}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteProduct(p.id)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition cursor-pointer"
                    title="حذف المنتج"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="bg-white p-8 rounded-2xl text-center text-gray-500">
                لا توجد طلبات مسجلة حتى الآن.
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-gray-900">
                        {order.customerName || 'عميل زائر'}
                      </span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-100 text-[#551465] font-bold">
                        {order.phone}
                      </span>
                    </div>
                    {order.address && (
                      <p className="text-sm text-gray-500 mt-1">العنوان: {order.address}</p>
                    )}
                    <p className="text-sm font-bold text-emerald-700 mt-1">
                      الإجمالي: {order.total}
                    </p>
                  </div>
                   <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleUpdateOrderStatus(order.id, 'completed')}
                      className={px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        order.status === 'completed'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-emerald-50'
                      }}
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>مكتمل</span>
                    </button>
                    <button
                      onClick={() => handleUpdateOrderStatus(order.id, 'pending')}
                      className={px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        order.status !== 'completed'
                          ? 'bg-amber-500 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-amber-50'
                      }}
                    >
                      <Clock className="w-4 h-4" />
                      <span>قيد التنفيذ</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
