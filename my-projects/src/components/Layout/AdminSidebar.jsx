import { 
  Home, 
  Users, 
  ShoppingBag, 
  ClipboardList, 
  Settings, 
  Building,
  Tag,
  Percent,
  PieChart,
  Star,
  Package,
  MessageSquare
} from "lucide-react"
import { NavLink, useLocation } from "react-router-dom"

function classNames(...classes) {
  return classes.filter(Boolean).join(" ")
}

export default function AdminSidebar() {
  const location = useLocation()

  const navigation = [
    {
      name: "Dashboard",
      href: "/admin/dashboard",
      icon: Home,
      current: location.pathname === "/admin/dashboard",
    },
    {
      name: "Users",
      href: "/admin/users",
      icon: Users,
      current: location.pathname === "/admin/users",
    },
    {
      name: "Products",
      href: "/admin/products",
      icon: ShoppingBag,
      current: location.pathname === "/admin/products",
    },
    {
      name: "Orders",
      href: "/admin/orders",
      icon: ClipboardList,
      current: location.pathname === "/admin/orders",
    },
   
    {
      name: "Suppliers",
      href: "/admin/suppliers",
      icon: Building,
      current: location.pathname === "/admin/suppliers",
    },
    {
      name: "Categories",
      href: "/admin/categories",
      icon: Tag,
      current: location.pathname === "/admin/categories",
    },
    {
      name: "Analytics",
      href: "/admin/analytics",
      icon: PieChart,
      current: location.pathname === "/admin/analytics",
    },
    {
      name: "Stock",
      href: "/admin/stock",
      icon: Package,
      current: location.pathname === "/admin/stock",
    },
    {
      name: "Coupons",
      href: "/admin/coupons",
      icon: Percent,
      current: location.pathname === "/admin/coupons",
    },
    {
      name: "Reviews",
      href: "/admin/reviews",
      icon: Star,
      current: location.pathname === "/admin/reviews",
    },
    {
      name: "Chat",
      href: "/admin/chat",
      icon: MessageSquare,
      current: location.pathname === "/admin/chat",
    },
     {
      name: "Settings",
      href: "/admin/settings",
      icon: Settings,
      current: location.pathname === "/admin/settings",
    },
   
  ]

  return (
    <div className="flex flex-col gap-y-5 overflow-y-auto border-r border-gray-200 bg-white px-4 pb-4 w-80">
      <nav className="flex flex-1 flex-col">
        <ul className="flex flex-1 flex-col gap-y-7">
          <li>
            <ul className="-mx-2 space-y-1">
              {navigation.map((item) => (
                <li key={item.name}>
                  <NavLink
                    to={item.href}
                    className={({ isActive }) =>
                      classNames(
                        isActive
                          ? "bg-gray-50 text-indigo-700"
                          : "text-gray-700 hover:bg-gray-50 hover:text-indigo-700",
                        "group flex gap-x-2 rounded-md p-2 text-sm font-semibold leading-6",
                      )
                    }
                  >
                    <item.icon
                      className={classNames(
                        item.current ? "text-indigo-700" : "text-gray-400 group-hover:text-indigo-700",
                        "h-5 w-5 shrink-0",
                      )}
                      aria-hidden="true"
                    />
                    {item.name}
                  </NavLink>
                </li>
              ))}
            </ul>
          </li>
          <li className="mt-auto">
          
          </li>
        </ul>
      </nav>
    </div>
  )
}