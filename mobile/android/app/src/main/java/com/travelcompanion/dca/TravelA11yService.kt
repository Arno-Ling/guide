package com.travelcompanion.dca

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.AccessibilityServiceInfo
import android.accessibilityservice.GestureDescription
import android.graphics.Path
import android.os.Bundle
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.util.Log

/**
 * 智游伴侣 AccessibilityService — 设备控制代理。
 *
 * 用于在用户授权下自动操作携程等 App 完成预订。
 * 仅在用户每次任务显式授权后激活。
 */
class TravelA11yService : AccessibilityService() {

    companion object {
        private const val TAG = "TravelA11y"
        var instance: TravelA11yService? = null
            private set

        fun isRunning(): Boolean = instance != null
    }

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this

        val info = AccessibilityServiceInfo().apply {
            eventTypes = AccessibilityEvent.TYPES_ALL_MASK
            feedbackType = AccessibilityServiceInfo.FEEDBACK_GENERIC
            flags = AccessibilityServiceInfo.FLAG_INCLUDE_NOT_IMPORTANT_VIEWS or
                    AccessibilityServiceInfo.FLAG_REPORT_VIEW_IDS or
                    AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS
            notificationTimeout = 100
        }
        serviceInfo = info
        Log.i(TAG, "AccessibilityService 已连接")
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        // 事件监听（用于等待页面加载完成）
    }

    override fun onInterrupt() {
        Log.w(TAG, "AccessibilityService 被中断")
    }

    override fun onDestroy() {
        instance = null
        super.onDestroy()
    }

    // ===== 公开 API =====

    /**
     * 读取当前屏幕的 UI 树。
     */
    fun readUiTree(): List<Map<String, Any?>> {
        val root = rootInActiveWindow ?: return emptyList()
        val nodes = mutableListOf<Map<String, Any?>>()
        traverseNode(root, nodes, 0)
        return nodes
    }

    /**
     * 点击指定文本的节点。
     */
    fun clickByText(text: String): Boolean {
        val root = rootInActiveWindow ?: return false
        val nodes = root.findAccessibilityNodeInfosByText(text)
        if (nodes.isNullOrEmpty()) return false

        val node = nodes[0]
        return if (node.isClickable) {
            node.performAction(AccessibilityNodeInfo.ACTION_CLICK)
        } else {
            // 向上找可点击的父节点
            var parent = node.parent
            while (parent != null) {
                if (parent.isClickable) {
                    return parent.performAction(AccessibilityNodeInfo.ACTION_CLICK)
                }
                parent = parent.parent
            }
            false
        }
    }

    /**
     * 在输入框中输入文本。
     */
    fun inputText(text: String): Boolean {
        val root = rootInActiveWindow ?: return false
        val focusedNode = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT) ?: return false

        val args = Bundle().apply {
            putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text)
        }
        return focusedNode.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)
    }

    /**
     * 点击屏幕坐标。
     */
    fun clickAt(x: Float, y: Float): Boolean {
        val path = Path().apply {
            moveTo(x, y)
        }
        val gesture = GestureDescription.Builder()
            .addStroke(GestureDescription.StrokeDescription(path, 0, 100))
            .build()
        return dispatchGesture(gesture, null, null)
    }

    /**
     * 滑动操作。
     */
    fun swipe(startX: Float, startY: Float, endX: Float, endY: Float, duration: Long = 300): Boolean {
        val path = Path().apply {
            moveTo(startX, startY)
            lineTo(endX, endY)
        }
        val gesture = GestureDescription.Builder()
            .addStroke(GestureDescription.StrokeDescription(path, 0, duration))
            .build()
        return dispatchGesture(gesture, null, null)
    }

    /**
     * 按返回键。
     */
    fun pressBack(): Boolean {
        return performGlobalAction(GLOBAL_ACTION_BACK)
    }

    /**
     * 按 Home 键。
     */
    fun pressHome(): Boolean {
        return performGlobalAction(GLOBAL_ACTION_HOME)
    }

    // ===== 内部方法 =====

    private fun traverseNode(node: AccessibilityNodeInfo, result: MutableList<Map<String, Any?>>, depth: Int) {
        val map = mapOf<String, Any?>(
            "text" to node.text?.toString(),
            "className" to node.className?.toString(),
            "viewId" to node.viewIdResourceName,
            "clickable" to node.isClickable,
            "bounds" to node.getBoundsInScreen().let { "${it.left},${it.top},${it.right},${it.bottom}" },
            "depth" to depth
        )
        result.add(map)

        for (i in 0 until node.childCount) {
            val child = node.getChild(i) ?: continue
            traverseNode(child, result, depth + 1)
        }
    }

    private fun AccessibilityNodeInfo.getBoundsInScreen(): android.graphics.Rect {
        val rect = android.graphics.Rect()
        getBoundsInScreen(rect)
        return rect
    }
}
