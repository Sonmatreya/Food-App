import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { API_URL } from "../config/api";
import { resolveFoodImage } from "../utils/foodImage";
import "../Styles/Cart.css";
import FoodRecommendations from "../Components/FoodRecommendations";

function Cart() {
  const navigate = useNavigate();
  const location = useLocation();
  const { cartItems, increaseQuantity, decreaseQuantity, removeFromCart, getCartTotal } = useCart();
  const { showToast } = useToast();
  const [deliveryType, setDeliveryType] = useState("delivery");
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponLoading, setCouponLoading] = useState(true);
  const [couponLoadError, setCouponLoadError] = useState("");
  const [validatingCart, setValidatingCart] = useState(false);
  const [cartValidationError, setCartValidationError] = useState("");

  const loadCoupons = useCallback(async () => {
    setCouponLoading(true);
    try {
      setCouponLoadError("");
      const response = await fetch(`${API_URL}/api/coupons`, { credentials: "include" });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Unable to load coupons.");
      const now = Date.now();
      const activeCoupons = (Array.isArray(data.coupons) ? data.coupons : []).filter((coupon) =>
        coupon.active === true && coupon.status === "active" &&
        (!coupon.expiresAt || new Date(coupon.expiresAt).getTime() > now) &&
        typeof coupon.code === "string" && Number(coupon.value) > 0
      );
      setAvailableCoupons(activeCoupons);
    } catch (error) {
      setCouponLoadError(error.message || "Unable to load coupons. Please try again.");
      setAvailableCoupons([]);
    } finally { setCouponLoading(false); }
  }, []);

  useEffect(() => { loadCoupons(); }, [loadCoupons]);

  const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  const subtotal = roundMoney(getCartTotal());
  const totalQuantity = cartItems.reduce((total, item) => total + item.quantity, 0);
  const discount = appliedCoupon && subtotal >= Number(appliedCoupon.minimum)
    ? roundMoney(Math.min(
        appliedCoupon.type === "percentage"
          ? (subtotal * Number(appliedCoupon.value)) / 100
          : Math.min(Number(appliedCoupon.value), subtotal),
        appliedCoupon.maxDiscount !== null && appliedCoupon.maxDiscount !== undefined && Number.isFinite(Number(appliedCoupon.maxDiscount))
          ? Number(appliedCoupon.maxDiscount)
          : Infinity,
        subtotal
      ))
    : 0;
  const discountedSubtotal = roundMoney(Math.max(subtotal - discount, 0));
  const deliveryFee = deliveryType === "pickup" ? 0 : discountedSubtotal >= 40 ? 0 : 2.99;
  const serviceFee = deliveryType === "delivery" ? 1.49 : 0;
  const tax = roundMoney((discountedSubtotal + serviceFee) * 0.05);
  const grandTotal = roundMoney(discountedSubtotal + deliveryFee + serviceFee + tax);

  // A coupon selected from the Profile > Coupons page is kept until the
  // customer reaches the cart, where eligibility is checked against subtotal.
  useEffect(() => {
    if (!availableCoupons.length) return;
    const pendingCode = localStorage.getItem("foodPendingCouponCode");
    if (!pendingCode) return;
    const coupon = availableCoupons.find((item) => item.code === pendingCode && item.active === true && item.status === "active");
    localStorage.removeItem("foodPendingCouponCode");
    if (!coupon) {
      setCouponCode(pendingCode);
      setCouponMessage("That coupon is no longer available. Please choose an active offer.");
      return;
    }
    setCouponCode(coupon.code);
    if (subtotal < Number(coupon.minimum || 0)) {
      setCouponMessage(`Add ₹${Math.max(Number(coupon.minimum || 0) - subtotal, 0).toFixed(2)} more to use ${coupon.code}.`);
      return;
    }
    setAppliedCoupon(coupon);
    setCouponMessage(`Coupon ${coupon.code} applied successfully!`);
    showToast(`Coupon ${coupon.code} applied`, "success");
  }, [availableCoupons, subtotal, showToast]);

  useEffect(() => {
    if (appliedCoupon && subtotal < Number(appliedCoupon.minimum)) {
      setCouponMessage(`Coupon ${appliedCoupon.code} was removed because the minimum order value is ₹${Number(appliedCoupon.minimum).toFixed(2)}.`);
      setAppliedCoupon(null);
      setCouponCode("");
    }
  }, [subtotal, appliedCoupon]);

  const handleApplyCoupon = () => {
    const enteredCode = couponCode.trim().toUpperCase();
    if (!enteredCode) return setCouponMessage("Please enter a coupon code.");
    const coupon = availableCoupons.find((item) => item.code === enteredCode && item.active === true && item.status === "active");
    if (!coupon) return setCouponMessage("Invalid or inactive coupon code. Please try another one.");
    if (subtotal < Number(coupon.minimum)) return setCouponMessage(`Minimum order value for this coupon is ₹${Number(coupon.minimum).toFixed(2)}.`);
    setAppliedCoupon(coupon);
    setCouponCode(coupon.code);
    setCouponMessage(`Coupon ${coupon.code} applied successfully!`);
  };

  const handleRemoveCoupon = () => { setAppliedCoupon(null); setCouponCode(""); setCouponMessage(""); showToast("Coupon removed", "info"); };
  const handleSelectCoupon = (coupon) => {
    if (subtotal < Number(coupon.minimum)) {
      setCouponCode(coupon.code);
      setCouponMessage(
        `Add ₹${Math.max(Number(coupon.minimum) - subtotal, 0).toFixed(2)} more to use ${coupon.code}.`
      );
      return;
    }

    setCouponCode(coupon.code);
    setAppliedCoupon(coupon);
    setCouponMessage(`Coupon ${coupon.code} applied successfully!`);
    showToast(`Coupon ${coupon.code} applied`, "success");
  };
  const handleProceedToCheckout = async () => {
    if (validatingCart) return;
    setValidatingCart(true);
    setCartValidationError("");
    try {
      const checks = await Promise.all(cartItems.map(async (item) => {
        const foodId = String(item._id || item.id || item.cartItemId || "");
        if (!/^[a-f\d]{24}$/i.test(foodId)) return { name: item.name || "An item", issue: "has an invalid product reference" };
        const response = await fetch(`${API_URL}/api/foods/${encodeURIComponent(foodId)}`, { headers: { Accept: "application/json" } });
        const data = await response.json().catch(() => null);
        if (response.status === 404) return { name: item.name || "An item", issue: "is no longer on the menu" };
        if (!response.ok || !data?.success || !data?.food) throw new Error(data?.message || "We could not verify your cart. Please try again.");
        if (data.food.isAvailable === false) return { name: data.food.name || item.name || "An item", issue: "is currently unavailable" };
        if (Number(data.food.price) !== Number(item.price)) return { name: data.food.name || item.name || "An item", issue: "has a new price of ₹" + Number(data.food.price).toFixed(2) + ". Update it from the menu" };
        return null;
      }));
      const issues = checks.filter(Boolean);
      if (issues.length) { setCartValidationError(issues.map((item) => item.name + " " + item.issue + ".").join(" ")); return; }
      const checkoutState = { cartItems, subtotal, discount, deliveryFee, serviceFee, tax, grandTotal, deliveryType, coupon: appliedCoupon };
      navigate(deliveryType === "pickup" ? "/payment" : "/delivery-address", { state: checkoutState });
    } catch (error) { setCartValidationError(error.message || "Unable to verify your cart. Please try again."); }
    finally { setValidatingCart(false); }
  };
  useEffect(() => {
    if (!location.state?.autoCheckout || !cartItems.length) return;

    // Buy Now adds the selected item to the cart and immediately
    // continues through the normal checkout flow.
    navigate("/delivery-address", {
      state: {
        cartItems,
        subtotal,
        discount,
        deliveryFee,
        serviceFee,
        tax,
        grandTotal,
        deliveryType,
        coupon: appliedCoupon,
      },
      replace: true,
    });
  }, [location.state?.autoCheckout]);

  const getCartItemKey = (item) => item.cartItemId || item._id || item.id;

  if (!cartItems.length) return <div className="emptyCart"><div className="emptyCartIcon">🛒</div><h1>Your Cart is Empty</h1><p>Looks like you haven't added anything to your cart yet.</p><Link to="/menu"><button className="continueShopping">Browse Menu</button></Link></div>;

  return (
    <div className="cartPage">
      <div className="cartPageHeader"><div><h1>Your Cart</h1><p>{totalQuantity} {totalQuantity === 1 ? "item" : "items"} in your cart</p></div><Link to="/menu">← Continue Shopping</Link></div>
      <div className="cartLayout">
        <div className="cartMain">
          <div className="cartCard"><div className="cartCardHeader"><h2>Order Items</h2><span>{totalQuantity} {totalQuantity === 1 ? "item" : "items"}</span></div><div className="cartItems">
            {cartItems.map((item) => { const itemId = getCartItemKey(item); return <div className="cartItem" key={itemId}>
              <div className="cartItemImage">
                <img
                  src={resolveFoodImage(item.image) || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&q=80"}
                  alt={item.name || "Food item"}
                  loading="lazy"
                  onError={(event) => {
                    const image = event.currentTarget;
                    const fallback = "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&q=80";
                    if (image.src !== fallback) image.src = fallback;
                    else image.style.visibility = "hidden";
                  }}
                />
              </div>
              <div className="cartItemDetails"><span className="cartItemCategory">{item.category}</span><h3>{item.name}</h3><p className="cartItemUnitPrice">₹{Number(item.price).toFixed(2)} each</p>
                {item.cookingRequest && <div className="cartCookingRequest"><span>Cooking request:</span><p>{item.cookingRequest}</p></div>}
                <div className="cartItemBottom"><div className="cartQuantity"><button type="button" onClick={() => decreaseQuantity(itemId)} aria-label={`Decrease quantity of ${item.name}`}>−</button><span>{item.quantity}</span><button type="button" onClick={() => increaseQuantity(itemId)} aria-label={`Increase quantity of ${item.name}`}>+</button></div><button type="button" className="removeButton" onClick={() => removeFromCart(itemId)}>Remove</button></div>
              </div>
              <div className="cartItemTotal">₹{(item.price * item.quantity).toFixed(2)}</div>
            </div>; })}
          </div></div>

          <div className="cartCard"><div className="cartCardHeader"><h2>Delivery Method</h2></div><div className="deliveryOptions">
            {[{ key: "delivery", icon: "🛵", title: "Delivery", text: "Get your food delivered" }, { key: "pickup", icon: "🏪", title: "Pickup", text: "Pick up from restaurant" }].map((option) => <button type="button" key={option.key} className={`deliveryOption ${deliveryType === option.key ? "active" : ""}`} onClick={() => setDeliveryType(option.key)}><span className="deliveryIcon">{option.icon}</span><span><strong>{option.title}</strong><small>{option.text}</small></span><span className="deliveryCheck">{deliveryType === option.key ? "✓" : ""}</span></button>)}
          </div></div>

          {deliveryType === "pickup" && <div className="cartCard"><div className="cartCardHeader"><h2>Pickup Information</h2></div><div className="addressNote">🏪 You will collect your order from our restaurant.</div></div>}

          <div className="cartCard"><div className="cartCardHeader"><h2>Offers & Coupons</h2></div><div className="couponBox">
            <div className="couponInput"><span>🏷️</span><input type="text" value={couponCode} onChange={(event) => { setCouponCode(event.target.value.toUpperCase()); setCouponMessage(""); }} onKeyDown={(event) => event.key === "Enter" && handleApplyCoupon()} placeholder="Enter coupon code" maxLength={20}/><button type="button" onClick={handleApplyCoupon} disabled={!couponCode.trim() || couponLoading}>Apply</button></div>
            {couponMessage && <p className={`couponMessage ${appliedCoupon ? "success" : "error"}`}>{couponMessage}</p>}
            <div className="availableCoupons">
              <p>Available Coupons</p>
              {couponLoading && <small>Checking current offers…</small>}
              {couponLoadError && <div className="couponMessage error" role="alert">{couponLoadError} <button type="button" onClick={loadCoupons} disabled={couponLoading}>Retry</button></div>}
              {availableCoupons.map((coupon) => {
                const minimum = Number(coupon.minimum || 0);
                const eligible = subtotal >= minimum;
                const discountLabel = coupon.type === "percentage" ? `${coupon.value}% OFF` : `₹${Number(coupon.value).toFixed(2)} OFF`;
                const capLabel = coupon.type === "percentage" && coupon.maxDiscount !== null && coupon.maxDiscount !== undefined ? ` · Max ₹${Number(coupon.maxDiscount).toFixed(2)}` : "";
                return (
                  <button type="button" key={coupon.id || coupon.code} className={eligible ? "couponOffer eligible" : "couponOffer"} onClick={() => handleSelectCoupon(coupon)}>
                    <span className="couponOfferMain"><strong>{coupon.code}</strong><span>{discountLabel}{capLabel}</span></span>
                    <span className="couponOfferAction">{eligible ? "Apply" : `Add ₹${Math.max(minimum - subtotal, 0).toFixed(2)}`}</span>
                    <small>Minimum order ₹{minimum.toFixed(2)}</small>
                  </button>
                );
              })}
              {!couponLoading && !couponLoadError && !availableCoupons.length && <small>No active coupons available right now.</small>}
            </div>
            {appliedCoupon && <div className="appliedCoupon"><span className="couponAppliedIcon">✓</span><div><strong>{appliedCoupon.code}</strong><p>Coupon applied</p></div><button type="button" onClick={handleRemoveCoupon}>Remove</button></div>}
          </div></div>
        </div>

        <aside className="cartSummary">
          {deliveryType === "delivery" && deliveryFee > 0 && (
            <div className="deliveryProgress">
              <div><strong>₹{Math.max(40 - discountedSubtotal, 0).toFixed(2)}</strong> away from FREE delivery</div>
              <div className="deliveryProgressBar"><span style={{ width: `${Math.min((discountedSubtotal / 40) * 100, 100)}%` }} /></div>
            </div>
          )}
          <div className="summaryHeader"><h2>Order Summary</h2></div>
          <div className="summaryRows">
          <div className="summaryRow"><span>Subtotal</span><strong>₹{subtotal.toFixed(2)}</strong></div>
          {discount > 0 && <div className="summaryRow discountRow"><span>Discount</span><strong>-₹{discount.toFixed(2)}</strong></div>}
          <div className="summaryRow"><span>Delivery Fee</span><strong>{deliveryFee === 0 ? "FREE" : `₹${deliveryFee.toFixed(2)}`}</strong></div>
          <div className="summaryRow"><span>Service Fee</span><strong>₹{serviceFee.toFixed(2)}</strong></div>
          <div className="summaryRow"><span>Tax</span><strong>₹{tax.toFixed(2)}</strong></div>
        </div>
        {deliveryType === "delivery" && deliveryFee === 0 && <p className="freeDeliveryMessage">🎉 You unlocked FREE delivery!</p>}
        <div className="summaryDivider"></div><div className="summaryRow grandTotal"><span>Total</span><strong>₹{grandTotal.toFixed(2)}</strong></div>
        {discount > 0 && <p className="totalSavings">You saved ₹{discount.toFixed(2)}</p>}
        {cartValidationError && <div className="cartValidationError" role="alert"><strong>Please review your cart</strong><p>{cartValidationError}</p><Link to="/menu">View menu and update items</Link></div>}<button type="button" className="checkoutButton" onClick={handleProceedToCheckout} disabled={validatingCart}>{validatingCart ? "Checking availability…" : deliveryType === "delivery" ? "Proceed to Address" : "Proceed to Checkout"}<span>{validatingCart ? "…" : "→"}</span></button><p className="cartRewardsHint">⭐ Have Foodie Points? You can redeem them on the payment step.</p><p className="secureCheckout">🔒 Secure checkout</p></aside>
      </div>
    </div>
  );
}

export default Cart;
