import ExpoModulesCore
import UIKit

struct HdmiPlacement {
  var x = 0
  var y = 0
  var scale: CGFloat = 1

  var status: [String: Any] { ["x": x, "y": y, "scale": Double(scale)] }
}

enum HdmiPattern: String {
  case off, grid, panels, white
}

/// One LED panel in HDMI pixels; the radii look round on the physical panel.
struct HdmiPatternPanel: Record {
  @Field var label = ""
  @Field var x = 0
  @Field var y = 0
  @Field var width = 0
  @Field var height = 0
  @Field var radiusX = 0.0
  @Field var radiusY = 0.0
}

// Draw in HDMI pixels, independently of the video's placement or dimensions.
final class HdmiCalibrationView: UIView {
  private var pattern = HdmiPattern.off
  private var panels: [HdmiPatternPanel] = []
  private let panelColors: [UIColor] = [
    UIColor(red: 0, green: 0.12, blue: 0.45, alpha: 1),
    UIColor(red: 0, green: 0.32, blue: 0.1, alpha: 1),
    UIColor(red: 0.42, green: 0.06, blue: 0, alpha: 1),
  ]

  override init(frame: CGRect) {
    super.init(frame: frame)
    backgroundColor = .black
    isOpaque = true
    isUserInteractionEnabled = false
    contentMode = .redraw
  }

  required init?(coder: NSCoder) { nil }

  func show(_ pattern: HdmiPattern, panels: [HdmiPatternPanel]) {
    self.pattern = pattern
    self.panels = panels
    setNeedsDisplay()
  }

  override func draw(_ rect: CGRect) {
    guard let context = UIGraphicsGetCurrentContext() else { return }
    let scale = window?.screen.scale ?? 1
    let width = Int((bounds.width * scale).rounded())
    let height = Int((bounds.height * scale).rounded())
    guard width > 0, height > 0 else { return }
    context.saveGState()
    context.scaleBy(x: 1 / scale, y: 1 / scale)
    context.setShouldAntialias(false)
    switch pattern {
    case .off: break
    case .grid: drawGrid(context, width: width, height: height)
    case .panels: drawPanels(context, width: width, height: height)
    case .white:
      // Enough to find dead modules without driving every LED at full current.
      context.setFillColor(UIColor(white: 0.7, alpha: 1).cgColor)
      context.fill(CGRect(x: 0, y: 0, width: width, height: height))
    }
    context.restoreGState()
  }

  // Magenta stripes are HDMI pixels no panel should show.
  private func drawPanels(_ context: CGContext, width: Int, height: Int) {
    context.setFillColor(UIColor(red: 0.25, green: 0, blue: 0.25, alpha: 1).cgColor)
    context.fill(CGRect(x: 0, y: 0, width: width, height: height))
    context.setStrokeColor(UIColor.magenta.cgColor)
    context.setLineWidth(6)
    for offset in stride(from: -height, to: width, by: 32) {
      context.move(to: CGPoint(x: offset, y: height))
      context.addLine(to: CGPoint(x: offset + height, y: 0))
    }
    context.strokePath()
    for (index, panel) in panels.enumerated() {
      drawPanel(context, panel, color: panelColors[index % panelColors.count], frameWidth: CGFloat(width))
    }
  }

  private func drawPanel(_ context: CGContext, _ panel: HdmiPatternPanel, color: UIColor, frameWidth: CGFloat) {
    let area = CGRect(x: panel.x, y: panel.y, width: panel.width, height: panel.height)
    context.saveGState()
    context.clip(to: area)
    context.setFillColor(color.cgColor)
    context.fill(area)
    context.setStrokeColor(UIColor(white: 0.6, alpha: 1).cgColor)
    context.setLineWidth(1)
    context.move(to: CGPoint(x: area.minX, y: area.minY))
    context.addLine(to: CGPoint(x: area.maxX, y: area.maxY))
    context.move(to: CGPoint(x: area.maxX, y: area.minY))
    context.addLine(to: CGPoint(x: area.minX, y: area.maxY))
    context.strokePath()
    context.setShouldAntialias(true)
    context.setLineWidth(4)
    context.setStrokeColor(UIColor.white.cgColor)
    context.strokeEllipse(in: CGRect(x: area.midX - panel.radiusX, y: area.midY - panel.radiusY,
                                     width: panel.radiusX * 2, height: panel.radiusY * 2))
    context.setShouldAntialias(false)
    // Two white pixels on the panel's own edge, then black, then corner marks: a missing
    // pixel or a magenta one is visible from a distance.
    context.setLineWidth(2)
    context.stroke(area.insetBy(dx: 1, dy: 1))
    context.setStrokeColor(UIColor.black.cgColor)
    context.setLineWidth(4)
    context.stroke(area.insetBy(dx: 4, dy: 4))
    context.setFillColor(UIColor.yellow.cgColor)
    let arm = min(48, min(area.width, area.height) / 4)
    for x in [area.minX + 6, area.maxX - 6 - arm] {
      for y in [area.minY + 6, area.maxY - 16] { context.fill(CGRect(x: x, y: y, width: arm, height: 10)) }
    }
    for x in [area.minX + 6, area.maxX - 16] {
      for y in [area.minY + 6, area.maxY - 6 - arm] { context.fill(CGRect(x: x, y: y, width: 10, height: arm)) }
    }
    context.setShouldAntialias(true)
    let name = "▲ \(panel.label)"
    let visibleWidth = max(0, min(frameWidth, area.maxX) - max(0, area.minX))
    let size = max(16, min(72, visibleWidth / CGFloat(max(6, name.count)) * 1.1))
    // Keep the text readable on a panel the frame cuts off.
    let textX = (max(0, area.minX) + min(frameWidth, area.maxX)) / 2
    drawCentered(name, font: .systemFont(ofSize: size, weight: .bold), x: textX, y: area.midY - size)
    drawCentered("x \(panel.x)–\(panel.x + panel.width)   y \(panel.y)–\(panel.y + panel.height)",
                 font: .monospacedSystemFont(ofSize: max(12, size / 3), weight: .medium), x: textX, y: area.midY + size / 2)
    context.restoreGState()
  }

  private func drawCentered(_ text: String, font: UIFont, x: CGFloat, y: CGFloat) {
    let attributes: [NSAttributedString.Key: Any] = [.font: font, .foregroundColor: UIColor.white]
    let size = (text as NSString).size(withAttributes: attributes)
    (text as NSString).draw(at: CGPoint(x: x - size.width / 2, y: y - size.height / 2), withAttributes: attributes)
  }

  private func drawGrid(_ context: CGContext, width: Int, height: Int) {
    let accents: [UIColor] = [.cyan, .yellow, .magenta, .green]
    for vertical in [true, false] {
      for position in stride(from: 0, to: vertical ? width : height, by: 64) {
        let color = position.isMultiple(of: 512) ? accents[(position / 512) % accents.count]
          : UIColor(white: position.isMultiple(of: 128) ? 0.7 : 0.3, alpha: 1)
        context.setStrokeColor(color.cgColor)
        context.setLineWidth(1)
        let offset = CGFloat(position) + 0.5
        context.move(to: vertical ? CGPoint(x: offset, y: 0) : CGPoint(x: 0, y: offset))
        context.addLine(to: vertical ? CGPoint(x: offset, y: CGFloat(height)) : CGPoint(x: CGFloat(width), y: offset))
        context.strokePath()
      }
    }
    context.setShouldAntialias(true)
    let attributes: [NSAttributedString.Key: Any] = [
      .font: UIFont.monospacedSystemFont(ofSize: 12, weight: .medium),
      .foregroundColor: UIColor.white, .backgroundColor: UIColor.black,
    ]
    for y in stride(from: 0, to: height, by: 128) {
      for x in stride(from: 0, to: width, by: 128) {
        let label = "\(x),\(y)" as NSString
        let size = label.size(withAttributes: attributes)
        label.draw(at: CGPoint(x: max(2, min(CGFloat(x + 4), CGFloat(width) - size.width - 2)),
                               y: max(2, min(CGFloat(y + 4), CGFloat(height) - size.height - 2))),
                   withAttributes: attributes)
      }
    }
    context.setShouldAntialias(false)
    context.setStrokeColor(UIColor.white.cgColor)
    context.setLineWidth(2)
    context.stroke(CGRect(x: 1, y: 1, width: width - 2, height: height - 2))
  }
}
