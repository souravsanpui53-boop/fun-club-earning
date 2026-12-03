// Auto Replace All Courses -> All Events
// Hook for React components
export const useEventLabel = () => {
  return "All Events";
};

// Safe dynamic DOM text replacer that automatically converts:
// "All Courses" -> "All Events"
// "all courses" -> "All Events"
// "ALL COURSES" -> "ALL EVENTS"
// Works on initial load and via MutationObserver for any dynamic content
export function initAutoEventLabelReplacer() {
  if (typeof window === 'undefined') return;

  function replaceInText(text: string): string {
    return text
      .replace(/ALL COURSES/g, 'ALL EVENTS')
      .replace(/All Courses/g, 'All Events')
      .replace(/all courses/g, 'All Events');
  }

  function replaceCoursesInNode(node: Node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const val = node.nodeValue;
      if (val && /All Courses/i.test(val)) {
        const updated = replaceInText(val);
        if (updated !== val) {
          node.nodeValue = updated;
        }
      }
    } else {
      if (node.nodeName === 'SCRIPT' || node.nodeName === 'STYLE') return;
      for (let i = 0; i < node.childNodes.length; i++) {
        replaceCoursesInNode(node.childNodes[i]);
      }
    }
  }

  function replaceCourses() {
    if (document.body) {
      replaceCoursesInNode(document.body);
    }
  }

  // Page load e ekbar
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', replaceCourses);
  } else {
    replaceCourses();
  }

  // Dynamic load e MutationObserver (React er jonno)
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'characterData' && mutation.target.nodeType === Node.TEXT_NODE) {
        const val = mutation.target.nodeValue;
        if (val && /All Courses/i.test(val)) {
          const updated = replaceInText(val);
          if (updated !== val) {
            mutation.target.nodeValue = updated;
          }
        }
      } else if (mutation.type === 'childList') {
        mutation.addedNodes.forEach((node) => {
          replaceCoursesInNode(node);
        });
      }
    }
  });

  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    });
  }
}
