function ReviewsFooter({ children }: { children?: React.ReactNode }) {
    return (
        <footer className="site-footer">
            <span>© {new Date().getFullYear()} Michael L.</span>
            {children}
        </footer>
    );
}

export default ReviewsFooter;
