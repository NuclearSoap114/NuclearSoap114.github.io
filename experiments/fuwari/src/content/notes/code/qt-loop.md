---
public: true
title: "Qt 关了窗口，app.exec() 就返回了吗？"
series: "Qt"
subject: "Qt"
section: "信号与事件"
slug: "code/qt-loop"
order: 328
---

## 让窗口自己点“关闭”

把 `button->click();` 写在 `int code = app.exec();` 后面，点击要等循环退出，循环又在等点击。

试试把点击交给定时器（Qt 6 Widgets）。

```cpp
#include <QtWidgets>

int main(int argc, char *argv[]) {
    QApplication app(argc, argv);
    QWidget window;
    window.setWindowTitle("第一扇窗");
    auto *button = new QPushButton("关闭", &window);
    QObject::connect(button, &QPushButton::clicked,
        &window, &QWidget::close);
    window.show();

    QTimer::singleShot(0, [&] {
        qInfo() << "点关闭";
        button->click();
        qInfo() << "窗口可见" << window.isVisible();
    });
    qInfo() << "exec 前";
    int code = app.exec();
    qInfo() << "exec 后" << code;
    return code;
}
```

```text
exec 前
点关闭
窗口可见 false
exec 后 0
```

`show()` 请求显示就返回了。即使延时为 0，这次点击也要等 `exec()` 启动[事件循环](https://doc.qt.io/qt-6/qcoreapplication.html#exec)。

关掉唯一的窗口，Qt 默认会请求退出。打印 `false` 时，窗口已关，回调还在跑。等循环退出，`exec()` 才返回，程序接着打印最后一行。
