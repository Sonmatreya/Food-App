import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

// Icons
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";

// Data, context and assets
import BannerImage from "../assets/pizza.jpeg";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { API_URL } from "../config/api";
import { resolveFoodImage } from "../utils/foodImage";

// Styles
import "../Styles/Home.css";
import RecentlyViewed from "../Components/RecentlyViewed";
import FoodRecommendations from "../Components/FoodRecommendations";
import PromoBanners from "../Components/PromoBanners";


/* =========================================================
   HOME PAGE
   ========================================================= */

function Home() {
  /* =======================================================
     1. STATE AND CART
     ======================================================= */

  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const [addedFoodIds, setAddedFoodIds] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [availableFoods, setAvailableFoods] = useState([]);
  const [foodsLoading, setFoodsLoading] = useState(true);
  const [foodsError, setFoodsError] = useState("");
  const [reloadFoods, setReloadFoods] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadFoods = async () => {
      try {
        const response = await fetch(`${API_URL}/api/foods?available=true`, {
          credentials: "include",
        });
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "The live menu is temporarily unavailable.");
        }
        if (!cancelled) {
          setAvailableFoods(Array.isArray(data.foods) ? data.foods : []);
          setFoodsError("");
        }
      } catch (error) {
        if (!cancelled) {
          setAvailableFoods([]);
          setFoodsError(error.message || "The live menu could not be loaded. Please try again.");
        }
      } finally {
        if (!cancelled) setFoodsLoading(false);
      }
    };

    loadFoods();
    return () => {
      cancelled = true;
    };
  }, [reloadFoods]);


  /* =======================================================
     2. HOME PAGE DATA
     ======================================================= */

  const popularFoods = [...availableFoods]
    .sort((a, b) => {
      const featuredDifference = Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
      if (featuredDifference) return featuredDifference;
      const ratingA = Number(a.rating || 0);
      const ratingB = Number(b.rating || 0);
      if (ratingA !== ratingB) return ratingB - ratingA;
      return Number(b.ratingCount || 0) - Number(a.ratingCount || 0);
    })
    .slice(0, 4);
  const featuredFood = availableFoods.find((food) => food.isFeatured) || popularFoods[0];
  const isCartableFood = (food) => /^[a-f\d]{24}$/i.test(String(food?._id || food?.id || ""));

  const categoryIcons = {
    pizza: "🍕",
    burger: "🍔",
    burgers: "🍔",
    pasta: "🍝",
    noodles: "🍜",
    healthy: "🥗",
    drinks: "🥤",
    beverage: "🥤",
    momo: "🥤",
  };

  const categories = useMemo(() => {
    const source = availableFoods;
    const counts = source.reduce((result, food) => {
      const name = food.category?.trim();
      if (name) result[name] = (result[name] || 0) + 1;
      return result;
    }, {});

    return Object.entries(counts).slice(0, 6).map(([name, count]) => {
      const representativeFood = source.find(
        (food) => food.category?.trim() === name && food.image
      ) || source.find((food) => food.category?.trim() === name);
      return {
        icon: categoryIcons[name.toLowerCase()] || "🍽️",
        name,
        count: `${count} ${count === 1 ? "dish" : "dishes"}`,
        image: representativeFood?.image,
        imageAlt: representativeFood?.name || name,
      };
    });
  }, [availableFoods]);

  const benefits = [
    {
      icon: <LocalShippingOutlinedIcon />,
      title: "Fast delivery",
      text: "Fresh food delivered to your door without the long wait.",
    },
    {
      icon: <VerifiedOutlinedIcon />,
      title: "Quality first",
      text: "Carefully selected ingredients and meals prepared with care.",
    },
    {
      icon: <AccessTimeOutlinedIcon />,
      title: "Easy ordering",
      text: "Browse, customize and place your order in just a few steps.",
    },
  ];




  /* =======================================================
     3. EVENT HANDLERS
     ======================================================= */

  const handleSearch = (event) => {
    event.preventDefault();

    const trimmedSearch = searchTerm.trim();

    if (!trimmedSearch) {
      navigate("/menu");
      return;
    }

    navigate(`/menu?search=${encodeURIComponent(trimmedSearch)}`);
  };

  const handleAddToCart = (food) => {
    if (!isCartableFood(food)) {
      showToast("This is a sample dish. Open the live menu to order available items.", "info");
      navigate("/menu");
      return;
    }

    addToCart(food, 1);
    showToast(`${food.name} added to your cart`, "success");
    const foodId = food._id || food.id;

    setAddedFoodIds((currentIds) => {
      if (currentIds.includes(foodId)) return currentIds;
      return [...currentIds, foodId];
    });
  };


  /* =======================================================
     4. PAGE UI
     ======================================================= */

  return (
    <main className="homePage">
      <div className="storefrontAnnouncement" role="note">
        <span className="storefrontAnnouncementDot" />
        <strong>GOOD FOOD, ONE EASY ORDER</strong>
        <span>Browse the live menu and find your next favourite.</span>
        <Link to="/menu">Shop menu <ArrowForwardIcon /></Link>
      </div>

      {/* ===================================================
          4.1 HERO SECTION
          =================================================== */}
      <section className="heroSection heroEditorialLayout">
        <div className="heroEditorialCopy">
          <div className="heroEditorialEyebrow">
            <span className="heroLiveDot" />
            GOOD FOOD. GOOD MOOD.
          </div>
          <h1>
            What sounds
            <br />
            good <em>right now?</em>
            <br />
            
          </h1>
          <p>
            Find the dishes you love, compare prices, and add your picks to the cart. Your next meal starts here.
          </p>

          <form className="heroSearch heroEditorialSearch" onSubmit={handleSearch}>
            <SearchRoundedIcon className="searchIcon" />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="What are you craving today?"
              aria-label="Search food"
            />
            <button type="submit">Search</button>
          </form>

          <div className="heroEditorialActions">
            <Link to="/menu" className="heroEditorialPrimary">
              Explore menu <ArrowForwardIcon />
            </Link>
            <span><VerifiedOutlinedIcon /> Browse live menu items</span>
          </div>
          <div className="heroEditorialStats">
            <div><strong>{availableFoods.length}</strong><span>{availableFoods.length === 1 ? "dish available" : "dishes available"}</span></div>
            <div><strong>{categories.length}</strong><span>{categories.length === 1 ? "category" : "categories"}</span></div>
            <div><strong>₹</strong><span>clear menu pricing</span></div>
          </div>
        </div>

        <div className="heroEditorialVisual">
          <div className="heroEditorialBackdrop" />
          <div className="heroEditorialImage">
            <img
              src={resolveFoodImage(featuredFood?.image) || BannerImage}
              alt={featuredFood?.name || "Discover food from the menu"}
              onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = BannerImage; }}
            />
          </div>
          <article className="heroEditorialFeature">
            <span className="heroEditorialFeatureLabel">
              {featuredFood?.isFeatured ? "FEATURED FROM THE MENU" : "DISCOVER THE MENU"}
            </span>
            <div className="heroEditorialFeatureRow">
              <div>
                <h2>{featuredFood?.name || "Something delicious"}</h2>
                <p>{featuredFood?.category || "Explore available dishes"}</p>
              </div>
              {featuredFood && <strong>₹{Number(featuredFood.price || 0).toFixed(2)}</strong>}
            </div>
            <Link to={featuredFood ? "/food/" + (featuredFood._id || featuredFood.id) : "/menu"}>
              {featuredFood ? "View dish" : "Explore menu"} <ArrowForwardIcon />
            </Link>
          </article>
        </div>
      </section>


      {/* ===================================================
          4.2 QUICK INFORMATION
          =================================================== */}
      <section className="quickInfoBar">
        <div>
          <LocalShippingOutlinedIcon />
          <div>
            <strong>Check delivery at checkout</strong>
            <span>Available options appear with your order</span>
          </div>
        </div>

        <div>
          <VerifiedOutlinedIcon />
          <div>
            <strong>Browse the live menu</strong>
            <span>See listed dishes and current prices</span>
          </div>
        </div>

        <div>
          <AccessTimeOutlinedIcon />
          <div>
            <strong>Order with clarity</strong>
            <span>Review your cart before checkout</span>
          </div>
        </div>
      </section>


      <section className="appetiteSection">
        <div className="experienceSectionHead"><div><span>START WITH A FEELING</span><h2>Pick your appetite.</h2></div><p>Not sure what to order? Start with the kind of food you’re in the mood for.</p></div>
        <div className="appetiteGrid">
          {[
            { label: "Comfort food", query: "comfort", note: "For the cosy days", symbol: "♡" },
            { label: "Something spicy", query: "spicy", note: "Turn up the flavour", symbol: "✳" },
            { label: "Fresh & light", query: "healthy", note: "Keep it refreshing", symbol: "✦" },
            { label: "Pizza night", query: "pizza", note: "A slice of happiness", symbol: "◒" },
            { label: "Veggie mood", query: "vegetarian", note: "Plant-forward picks", symbol: "❋" },
          ].map((item, index) => (
            <Link className={`appetiteCard appetiteCard-${index + 1}`} to={`/menu?search=${encodeURIComponent(item.query)}`} key={item.label}>
              <span className="appetiteSymbol">{item.symbol}</span><span className="appetiteNote">{item.note}</span><strong>{item.label}</strong><span className="appetiteArrow"><ArrowForwardIcon /></span>
            </Link>
          ))}
        </div>
      </section>
      <section className="liveMenuBand"><div className="liveMenuMark"><span>LIVE</span><strong>MENU</strong></div><div className="liveMenuText"><strong>{foodsLoading ? "Finding what’s cooking…" : `${availableFoods.length} dishes to discover`}</strong><span>Explore what’s currently available, with prices straight from the menu.</span></div><Link to="/menu">Explore all dishes <ArrowForwardIcon /></Link></section>

      <PromoBanners />

      {/* ===================================================
          4.3 CATEGORY SECTION
          =================================================== */}
      <section className="categorySection">
        <div className="sectionHeading">
          <div>
            <span>EXPLORE MENU</span>
            <h2>What are you craving?</h2>
          </div>
          <Link to="/menu" className="viewAllLink">
            See full menu
            <ArrowForwardIcon />
          </Link>
        </div>

        <div className="categoryGrid">
          {categories.map((category) => (
            <Link
              to={`/menu?category=${encodeURIComponent(category.name)}`}
              className="categoryCard categoryPhotoCard"
              key={category.name}
            >
              <div className="categoryPhoto">
                <img
                  src={resolveFoodImage(category.image) || BannerImage}
                  alt={category.imageAlt}
                  loading="lazy"
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = BannerImage;
                  }}
                />
                <span className="categoryPhotoShade" />
                <span className="categoryPhotoArrow"><ArrowForwardIcon /></span>
              </div>
              <div className="categoryMeta">
                <h3>{category.name}</h3>
                <p>{category.count}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>


      {/* ===================================================
          4.4 POPULAR FOOD SECTION
          =================================================== */}
      <section className="popularSection">
        <div className="sectionHeading">
          <div>
            <span>DISCOVER THE MENU</span>
            <h2>Find your next favourite</h2>
          </div>
          <Link to="/menu" className="viewAllLink">
            View all dishes
            <ArrowForwardIcon />
          </Link>
        </div>

        {foodsError && (
          <p className="homeMenuNotice" role="status">
            {foodsError} <Link to="/menu">Open the full menu</Link>{" "}
            <button type="button" onClick={() => { setFoodsLoading(true); setFoodsError(""); setReloadFoods((value) => value + 1); }}>Try again</button>
          </p>
        )}
        {foodsLoading && (
          <div className="foodGrid homeFoodSkeletonGrid" role="status" aria-label="Loading menu items" aria-live="polite">
            {Array.from({ length: 4 }, (_, index) => (
              <article className="foodCard homeFoodSkeleton" key={`food-skeleton-${index}`} aria-hidden="true">
                <div className="foodCardImage homeFoodSkeletonImage" />
                <div className="foodCardContent">
                  <span className="homeFoodSkeletonLine homeFoodSkeletonShort" />
                  <span className="homeFoodSkeletonLine homeFoodSkeletonTitle" />
                  <span className="homeFoodSkeletonLine" />
                  <div className="foodCardBottom"><span className="homeFoodSkeletonLine homeFoodSkeletonPrice" /><span className="homeFoodSkeletonButton" /></div>
                </div>
              </article>
            ))}
          </div>
        )}
        {!foodsLoading && !foodsError && !popularFoods.length && (
          <p className="homeMenuNotice" role="status">
            No dishes are available right now. Please check the full menu again soon.
          </p>
        )}
        <div className="foodGrid">
          {popularFoods.map((food) => {
            const foodId = food._id || food.id;
            const isAdded = addedFoodIds.includes(foodId);

            return (
              <article className="foodCard" key={food._id || food.id}>
                {/* Food image */}
                <Link
                  to={`/food/${foodId}`}
                  className="foodCardImage"
                >
                  <img src={resolveFoodImage(food.image) || BannerImage} alt={food.name} loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = BannerImage; }} />
                  {Number.isFinite(Number(food.rating)) && Number(food.rating) > 0 && Number(food.ratingCount) > 0 && <span className="foodRating" aria-label={`Rated ${Number(food.rating).toFixed(1)} out of 5 from ${Number(food.ratingCount)} reviews`}><StarRoundedIcon aria-hidden="true" />{Number(food.rating).toFixed(1)}</span>}
                </Link>

                {/* Food information */}
                <div className="foodCardContent">
                  <div className="foodCardTopline">
                    <span className="foodCategory">
                      {food.category}
                    </span>
                    <span>{food.isFeatured ? "Featured" : food.isVegetarian ? "Vegetarian" : "Menu item"}</span>
                  </div>

                  <Link to={`/food/${foodId}`}>
                    <h3>{food.name}</h3>
                  </Link>

                  <p>{food.description}</p>

                  {/* Price and add-to-cart button */}
                  <div className="foodCardBottom">
                    <strong>₹{Number(food.price || 0).toFixed(2)}</strong>
                    <button
                      type="button"
                      className={`addFoodButton ${isAdded ? "added" : ""}`}
                      onClick={() => handleAddToCart(food)}
                      aria-label={
                        isAdded
                          ? `${food.name} added to cart`
                          : `Add ${food.name} to cart`
                      }
                    >
                      <AddRoundedIcon />
                      {!isCartableFood(food) ? "View menu" : isAdded ? "Added" : "Add"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>


      <FoodRecommendations title="Picked for your next meal" subtitle="Discover more dishes from the live menu." />
      <RecentlyViewed />
    </main>
  );
}

export default Home;
