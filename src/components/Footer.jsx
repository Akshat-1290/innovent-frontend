import { Link } from "react-router-dom"
import { Facebook, Twitter, Linkedin, Instagram, Mail, MapPin, Phone } from "lucide-react"
import { useConfig } from "@/hooks/useConfig"

const socialIcons = {
  facebook: Facebook,
  twitter: Twitter,
  linkedin: Linkedin,
  instagram: Instagram
}

export default function Footer() {
  const config = useConfig()

  const socialLinks = Object.entries(config.company.social).map(([platform, url]) => ({
    name: platform.charAt(0).toUpperCase() + platform.slice(1),
    icon: socialIcons[platform],
    href: url
  }))

  return (
    <footer className="bg-gray-900 pt-16 pb-12 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-violet-500/5 rounded-full blur-3xl" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          {/* Company Info */}
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 flex items-center justify-center">
                <span className="text-white text-xl font-bold">{config.company.logo.text}</span>
              </div>
              <span className="text-xl font-bold text-white">
                {config.company.logo.fullText}
              </span>
            </div>
            <p className="text-gray-400 mb-6">
              {config.company.description}
            </p>
            <div className="flex space-x-4">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-400 hover:text-white transition-colors duration-300"
                >
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Company Links */}
          <div>
            <h3 className="text-white font-semibold mb-6">Company</h3>
            <ul className="space-y-4">
              {config.navigation.company.map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.href}
                    className="text-gray-400 hover:text-white transition-colors duration-300"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services Links */}
          <div>
            <h3 className="text-white font-semibold mb-6">Services</h3>
            <ul className="space-y-4">
              {config.navigation.services.map((link) => (
                <li key={link.name}>
                  <p
                    className="text-gray-400 hover:text-white transition-colors duration-300"
                  >
                    {link.name}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-white font-semibold mb-6">Contact Us</h3>
            <ul className="space-y-4">
              <li>
                <a
                  href={`mailto:${config.company.contact.email.primary}`}
                  className="text-gray-400 hover:text-white transition-colors duration-300 flex items-center"
                >
                  <Mail className="w-5 h-5 mr-2" />
                  {config.company.contact.email.primary}
                </a>
              </li>
              <li>
                <a
                  href={`tel:${config.company.contact.phone.primary.replace(/\D/g, '')}`}
                  className="text-gray-400 hover:text-white transition-colors duration-300 flex items-center"
                >
                  <Phone className="w-5 h-5 mr-2" />
                  {config.company.contact.phone.primary}
                </a>
              </li>
              <li className="flex items-start">
                <MapPin className="w-5 h-5 mr-2 mt-1 flex-shrink-0 text-gray-400" />
                <span className="text-gray-400">
                  {config.company.contact.address.street},
                  <br />
                  {config.company.contact.address.city}, {config.company.contact.address.state} {config.company.contact.address.zip},
                  <br />
                  {config.company.contact.address.country}
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <p className="text-gray-400 text-sm">
              © {new Date().getFullYear()} {config.company.name}. All rights reserved.
            </p>
            <div className="flex space-x-6">
              <Link
                to="/privacy"
                className="text-gray-400 hover:text-white text-sm transition-colors duration-300"
              >
                Privacy Policy
              </Link>
              <Link
                to="/terms"
                className="text-gray-400 hover:text-white text-sm transition-colors duration-300"
              >
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}