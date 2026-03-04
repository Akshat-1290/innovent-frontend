import { useCallback, useEffect, useState } from "react"
import { TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { apiClient } from "@/lib/apiClient"
import { Copy, ExternalLink, RefreshCcw, Upload } from "lucide-react"
import { toast } from "react-hot-toast"

const formatBytes = (value) => {
  const size = Number(value || 0)
  if (!Number.isFinite(size) || size <= 0) return "0 B"
  const units = ["B", "KB", "MB", "GB"]
  const index = Math.min(Math.floor(Math.log(size) / Math.log(1024)), units.length - 1)
  const normalized = size / 1024 ** index
  return `${normalized.toFixed(index === 0 ? 0 : 1)} ${units[index]}`
}

const formatDateTime = (value) => {
  if (!value) return "Not available"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "Not available"
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}

export default function AdminAssetsSection() {
  const [assets, setAssets] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [lastUploadedUrl, setLastUploadedUrl] = useState("")

  const fetchAssets = useCallback(async () => {
    try {
      setIsLoading(true)
      const { response, data } = await apiClient.get("/api/admin/assets?limit=20", {
        auth: true,
      })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to fetch assets")
      }
      setAssets(Array.isArray(data.assets) ? data.assets : [])
    } catch (error) {
      console.error("Admin assets fetch error:", error)
      toast.error(error.message || "Unable to load assets")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAssets()
  }, [fetchAssets])

  const copyToClipboard = async (value) => {
    try {
      await navigator.clipboard.writeText(String(value || ""))
      toast.success("Link copied")
    } catch {
      toast.error("Unable to copy link")
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Choose a file first")
      return
    }
    try {
      setIsUploading(true)
      const formData = new FormData()
      formData.append("file", selectedFile)
      const { response, data } = await apiClient.post("/api/admin/assets/upload", formData, {
        auth: true,
      })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to upload file")
      }
      setLastUploadedUrl(data?.asset?.url || "")
      setSelectedFile(null)
      const input = document.getElementById("admin-asset-file-input")
      if (input) input.value = ""
      toast.success(data?.message || "Asset uploaded")
      await fetchAssets()
    } catch (error) {
      console.error("Admin asset upload error:", error)
      toast.error(error.message || "Unable to upload file")
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <TabsContent value="assets">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-white">Assets Library</h2>
            <p className="text-sm text-gray-300 mt-1">
              Upload images/docs and reuse links in job matches, applications, and updates.
            </p>
          </div>
          <Button
            onClick={fetchAssets}
            disabled={isLoading}
            className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
          >
            <RefreshCcw className={`w-4 h-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
            {isLoading ? "Refreshing..." : "Refresh"}
          </Button>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 md:p-5 space-y-4">
          <p className="text-sm text-gray-200">
            Supported: JPG, PNG, WEBP, GIF, SVG, PDF, DOC, DOCX, TXT, CSV, ZIP. Max file size: 10 MB.
          </p>
          <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-start">
            <div className="rounded-xl border border-dashed border-white/20 bg-gray-900/30 p-3">
              <input
                id="admin-asset-file-input"
                type="file"
                onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
                className="block w-full text-sm text-gray-200 file:mr-3 file:rounded-md file:border-0 file:bg-violet-500 file:px-3 file:py-1.5 file:text-white hover:file:bg-violet-600"
              />
              <p className="mt-2 text-[11px] text-gray-400">Choose one file to upload and generate a reusable link.</p>
            </div>
            <Button
              onClick={handleUpload}
              disabled={isUploading}
              className="w-full md:w-auto md:min-w-[150px] bg-violet-500 hover:bg-violet-600 text-white"
            >
              <Upload className="w-4 h-4 mr-2" />
              {isUploading ? "Uploading..." : "Upload Asset"}
            </Button>
          </div>

          {selectedFile ? (
            <p className="text-xs text-gray-300">
              Selected: {selectedFile.name} ({formatBytes(selectedFile.size)})
            </p>
          ) : null}

          {lastUploadedUrl ? (
            <div className="rounded-xl border border-emerald-300/30 bg-emerald-500/10 p-3 flex flex-col md:flex-row md:items-center gap-2 md:justify-between">
              <p className="text-xs text-emerald-100 break-all">{lastUploadedUrl}</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => copyToClipboard(lastUploadedUrl)}
                  className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
                >
                  <Copy className="w-4 h-4 mr-1" />
                  Copy
                </Button>
                <a
                  href={lastUploadedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center rounded-md border border-white/20 bg-white/10 px-3 py-2 text-sm text-white hover:bg-white/20"
                >
                  <ExternalLink className="w-4 h-4 mr-1" />
                  Open
                </a>
              </div>
            </div>
          ) : null}
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 md:p-5">
          <h3 className="text-lg font-semibold text-white">Recently Uploaded</h3>
          <div className="mt-3 space-y-2 max-h-[560px] overflow-y-auto pr-1">
            {assets.map((asset) => (
              <article key={asset._id} className="rounded-xl border border-white/10 bg-gray-900/35 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-white break-all">{asset.originalFileName}</p>
                  <span className="text-[11px] px-2 py-1 rounded-full border border-violet-300/30 bg-violet-500/10 text-violet-100">
                    {asset.resourceType}
                  </span>
                </div>
                <p className="text-xs text-gray-400">
                  {asset.mimeType} � {formatBytes(asset.sizeBytes)} � {formatDateTime(asset.createdAt)}
                </p>
                <p className="text-xs text-gray-300 break-all">{asset.url}</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => copyToClipboard(asset.url)}
                    className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
                  >
                    <Copy className="w-4 h-4 mr-1" />
                    Copy Link
                  </Button>
                  <a
                    href={asset.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center rounded-md border border-white/20 bg-white/10 px-3 py-2 text-sm text-white hover:bg-white/20"
                  >
                    <ExternalLink className="w-4 h-4 mr-1" />
                    Open
                  </a>
                </div>
              </article>
            ))}
            {assets.length === 0 ? (
              <p className="text-sm text-gray-400">No assets uploaded yet.</p>
            ) : null}
          </div>
        </div>
      </div>
    </TabsContent>
  )
}
