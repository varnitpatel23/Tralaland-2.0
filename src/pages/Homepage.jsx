import React from "react";
import { Link } from "react-router-dom";

// --- NEW IMPORTS ---
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectCoverflow } from "swiper/modules";

// --- NEW: Import Swiper's CSS ---
import "swiper/css";
import "swiper/css/effect-coverflow";
import "swiper/css/autoplay";

import "./Homepage.css"; // Our custom styles
import goaImg from "../assets/goa.jpg";
import manaliImg from "../assets/manali.jpg";
import keralaImg from "../assets/kerala.jpg";
import jaipurImg from "../assets/jaipur.jpg";
import varanasiImg from "../assets/varanasi.jpg";
import rishikeshImg from "../assets/rishikesh.jpg";
import jodhpurImg from "../assets/jodhpur.jpg";
import ahmedabadImg from "../assets/ahmedabad.jpg";
import bangaloreImg from "../assets/bangalore.jpg";
import chennaiImg from "../assets/chennai.jpg";
import delhiImg from "../assets/delhi.jpg";
import hyderabadImg from "../assets/hyderabad.jpg";
import mumbaiImg from "../assets/mumbai.jpg";
import kashmirImg from "../assets/kashmir.jpg";
import kolkataImg from "../assets/kolkata.jpg";

// --- Assets ---
// In a real app, you'd get these from /src/assets/
// For now, we use placeholders.
// Go to Unsplash.com and search "Goa", "Manali", "Kerala"
// Download images and put them in /src/assets/
// Then import them: import goaImg from '../assets/goa.jpg'
const placeholderImg = (text) =>
  `https://via.placeholder.com/1200x400?text=${text}`;
const placeholderSquare = (text) =>
  `https://via.placeholder.com/400x400?text=${text}`;

function Homepage() {
  // Mock data for popular cities
  const popularCities = [
    { name: "Goa", img: goaImg },
    { name: "Manali", img: manaliImg },
    { name: "Kerala", img: keralaImg },
    { name: "Jaipur", img: jaipurImg },
    { name: "Delhi", img: delhiImg },
    { name: "Mumbai", img: mumbaiImg },
    { name: "Kashmir", img: kashmirImg },
    { name: "Bangalore", img: bangaloreImg },
    { name: "Chennai", img: chennaiImg },
    { name: "Kolkata", img: kolkataImg },
    { name: "Ahmedabad", img: ahmedabadImg },
    { name: "Varanasi", img: varanasiImg },
    { name: "Rishikesh", img: rishikeshImg },
    { name: "Jodhpur", img: jodhpurImg },
    { name: "Hyderabad", img: hyderabadImg },
  ];

  const inspirationData = [
    {
      title: "Spiritual Varanasi",
      info: "Find peace by the Ganges.",
      img: varanasiImg,
    },
    {
      title: "Adventure in Rishikesh",
      info: "River rafting & more!",
      img: rishikeshImg,
    },
    {
      title: "Royal Rajasthan",
      info: "Explore forts and deserts.",
      img: jodhpurImg,
    },
  ];

  return (
    <div className="homepage-container">
      {/* 1. Carousel for popular cities (NEW Swiper component) */}
      <Swiper
        modules={[Autoplay, EffectCoverflow]}
        effect="coverflow"
        grabCursor={true}
        centeredSlides={true}
        slidesPerView="auto"
        loop={true}
        autoplay={{
          delay: 3000,
          disableOnInteraction: false,
        }}
        coverflowEffect={{
          rotate: 0,
          stretch: 100,
          depth: 150,
          modifier: 1.5,
          slideShadows: false,
        }}
        className="hero-carousel"
      >
        {popularCities.map((city) => (
          <SwiperSlide key={city.name} className="carousel-slide">
            <img src={city.img} alt={city.name} />
            <div className="carousel-legend">
              <h2>Explore {city.name}</h2>
              <Link to="/login" className="carousel-btn">
                Plan Your Trip
              </Link>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>

      {/* 2. Attractive Divs (Inspiration Grid) - Unchanged */}
      <section className="inspiration-section">
        <h2>Find Your Next Adventure</h2>
        <div className="inspiration-grid">
          {inspirationData.map((item) => (
            <div key={item.title} className="inspiration-card">
              <img src={item.img} alt={item.title} />
              <div className="card-content">
                <h3>{item.title}</h3>
                <p>{item.info}</p>
                <Link to="/login" className="card-btn">
                  Learn More
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default Homepage;