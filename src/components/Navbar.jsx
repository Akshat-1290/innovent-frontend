import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X, ChevronDown } from 'lucide-react'
import { Button } from "@/components/ui/button"
import QuoteModal from "./QuoteModal"
import { useConfig } from "@/hooks/useConfig"
import { useAuth } from "@/hooks/useAuth"

const navigationItems = {
  company: {
    name: "Company",
    items: [
      { href: '/about', label: 'About Us' },
      { href: '/contact', label: 'Contact' },
    ]
  }
}

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const [isVisible, setIsVisible] = useState(true)
  const [lastScrollY, setLastScrollY] = useState(0)
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false)
  const config = useConfig()
  const { isAuthenticated, user, logout } = useAuth()
  const canAccessSubscription = isAuthenticated && Boolean(user?.isEmailVerified)

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY

      // Show/hide navbar based on scroll direction
      if (currentScrollY > lastScrollY) {
        setIsVisible(false) // Scrolling down
      } else {
        setIsVisible(true) // Scrolling up
      }

      // Add scrolled class after scrolling down a bit
      setIsScrolled(currentScrollY > 50)

      setLastScrollY(currentScrollY)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [lastScrollY])

  return (
    <>
      <nav
        className={`fixed w-full z-50 transition-all duration-500 ${
          !isVisible ? '-translate-y-full' : 'translate-y-0'
        } ${
          isScrolled
            ? 'bg-gray-900/80 backdrop-blur-md shadow-[0_0_15px_rgba(0,0,0,0.1)]'
            : 'bg-transparent'
        }`}
      >
        <div className="max-w-[82rem] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="flex-shrink-0 flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 flex items-center justify-center shadow-lg">
                  <span className="text-white text-lg font-bold">{config.company.logo.text}</span>
                </div>
                <span className="text-lg font-bold text-white">
                  {config.company.logo.fullText}
                </span>
              </Link>
            </div>

            <div className="hidden md:flex md:items-center md:space-x-6">
              <Link className="text-white text-base hover:text-gray-300 transition-colors" to="/careers">Careers</Link>
              {Object.entries(navigationItems).map(([key, section]) => (
                <NavDropdown
                  key={key}
                  label={section.name}
                  items={section.items}
                  isScrolled={isScrolled}
                />
              ))}
              {config.products && config.products.length > 0 && (
                <Link
                  to="/products"
                  className="text-white hover:text-gray-300 transition-colors duration-300"
                >
                  Products
                </Link>
              )}
              {canAccessSubscription && (
                <Link
                  to="/subscription"
                  className="text-white hover:text-gray-300 transition-colors duration-300"
                >
                  Subscription
                </Link>
              )}
              {isAuthenticated && (
                <Link
                  to="/services"
                  className="text-white hover:text-gray-300 transition-colors duration-300"
                >
                Track Your Services
                </Link>
              )}
              {isAuthenticated && (
                <Link
                  to="/support"
                  className="text-white hover:text-gray-300 transition-colors duration-300"
                >
                  Support
                </Link>
              )}
              {!isAuthenticated && (
                <Link
                to={"/auth/sign-up"}
                  className="border border-violet-500 text-violet-400
               hover:bg-violet-500 hover:text-white
               font-medium px-5 py-2 rounded-lg
               transition-all duration-300"
                >
                  Sign Up
                </Link>
              )}
              {!isAuthenticated && (
                <Link
                  to="/auth/login"
                  className="border border-violet-500 text-violet-400
               hover:bg-violet-500 hover:text-white
               font-medium px-5 py-2 rounded-lg
               transition-all duration-300"
                >
                  Log In
                </Link>
              )}
              {isAuthenticated && (
                <div className="flex items-center gap-3">
                  <Link
                    to="/profile"
                    className="border border-indigo-500 text-indigo-300 hover:bg-indigo-500 hover:text-white font-medium px-4 py-2 rounded-lg transition-all duration-300"
                  >
                    Profile
                  </Link>
                  <button
                    onClick={logout}
                    className="border border-violet-500 text-violet-400 hover:bg-violet-500 hover:text-white font-medium px-4 py-2 rounded-lg transition-all duration-300"
                  >
                    Logout
                  </button>
                </div>
              )}
              <Button
                onClick={() => setIsQuoteModalOpen(true)}
                className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white font-medium px-5 py-2 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg"
              >
                Get Quote
              </Button>
            </div>

            <div className="md:hidden flex items-center">
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="text-white hover:bg-white/10 rounded-lg p-2 transition-colors"
              >
                {isOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {isOpen && (
          <div className="md:hidden bg-gray-900/95 backdrop-blur-md shadow-lg border-b border-white/10">
            <div className="px-4 pt-2 pb-3 space-y-1">
            <Link className="text-white ml-4 hover:text-gray-300 transition-colors" to="/careers">Careers</Link>
              {Object.entries(navigationItems).map(([key, section]) => (
                <MobileNavDropdown
                  key={key}
                  label={section.name}
                  items={section.items}
                />
              ))}
              {!isAuthenticated && (
                <Link
                  to="/auth/sign-up"
                  className="block px-3 py-2 text-sm font-medium text-white/80 hover:text-white hover:bg-white/10 rounded-lg"
                >
                  Sign Up
                </Link>
              )}
              {canAccessSubscription && (
                <Link
                  to="/subscription"
                  className="block px-3 py-2 text-sm font-medium text-white/80 hover:text-white hover:bg-white/10 rounded-lg"
                >
                  Subscription
                </Link>
              )}
              {isAuthenticated && (
                <Link
                  to="/services"
                  className="block px-3 py-2 text-sm font-medium text-white/80 hover:text-white hover:bg-white/10 rounded-lg"
                >
                  Services
                </Link>
              )}
              {isAuthenticated && (
                <Link
                  to="/support"
                  className="block px-3 py-2 text-sm font-medium text-white/80 hover:text-white hover:bg-white/10 rounded-lg"
                >
                  Support
                </Link>
              )}
              {!isAuthenticated && (
                <Link
                  to="/auth/login"
                  className="block px-3 py-2 text-sm font-medium text-white/80 hover:text-white hover:bg-white/10 rounded-lg"
                >
                  Log In
                </Link>
              )}
              {isAuthenticated && (
                <Link
                  to="/profile"
                  className="block px-3 py-2 text-sm font-medium text-white/80 hover:text-white hover:bg-white/10 rounded-lg"
                >
                  Profile
                </Link>
              )}
              {isAuthenticated && (
                <button
                  onClick={logout}
                  className="w-full text-left px-3 py-2 text-sm font-medium text-white/80 hover:text-white hover:bg-white/10 rounded-lg"
                >
                  Logout
                </button>
              )}
              <div className="pt-4">
                <Button
                  onClick={() => setIsQuoteModalOpen(true)}
                  className="w-full bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white font-medium py-2 rounded-lg"
                >
                  Get Quote
                </Button>
              </div>
            </div>
          </div>
        )}
      </nav>

      <QuoteModal
        isOpen={isQuoteModalOpen}
        onClose={() => setIsQuoteModalOpen(false)}
      />
    </>
  )
}

function NavDropdown({ label, items }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="relative" onMouseEnter={() => setIsOpen(true)} onMouseLeave={() => setIsOpen(false)}>
      <button className="px-3 py-2 text-base font-medium transition-colors inline-flex items-center text-gray-200 hover:text-white">
        {label}
        <ChevronDown className="ml-1 h-4 w-4" />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-0 w-56 rounded-lg bg-gray-900/95 backdrop-blur-md shadow-lg ring-1 ring-white/10 py-1">
          {items.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className="block px-4 py-2 text-sm text-gray-300 hover:bg-white/10 hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function MobileNavDropdown({ label, items }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="space-y-1">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex justify-between items-center px-3 py-2 text-base font-medium text-white/80 hover:text-white hover:bg-white/10 rounded-lg"
      >
        {label}
        <ChevronDown className={`h-5 w-5 transform transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="pl-4 space-y-1">
          {items.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className="block px-3 py-2 text-sm font-medium text-white/70 hover:text-white hover:bg-white/10 rounded-lg"
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
