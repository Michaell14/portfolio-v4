import { useEffect } from 'react';
import { useNavigationType } from 'react-router-dom';

// Sets the tab title, and starts a page at the top unless the visitor got to
// it with the back or forward button.
function usePage(title: string) {
    const how = useNavigationType();
    useEffect(() => {
        document.title = title;
        if (how !== 'POP') window.scrollTo(0, 0);
    }, [title, how]);
}

export default usePage;
